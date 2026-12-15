import { basename, dirname, join, resolve } from 'node:path'
import {
  emitCss,
  layerStatement,
  parseTailwindTheme,
  readDtcg,
  readTokens,
  resolveLayers,
  WHITE,
} from '../core/index.ts'

import { CONFIG_FILE, loadConfig } from './config.ts'
import { emitProviderTsx, emitThemeTs, header, OUTPUT_FILES, readHeaderLibrary } from './emit.ts'
import { detectPackageManager, installCommands } from './install.ts'
import type { Context, Io } from './context.ts'
import { findInstalled, inRange, prerequisites, readProject, type Project } from './project.ts'
import type { Adapter } from '../adapters/index.ts'
import type { Config } from '../config.ts'
import type { Issue, Mode, ResolvedTokens, ThemeInput } from '../types.ts'

import pkg from '../../package.json' with { type: 'json' }

export const VERSION: string = pkg.version
export const DEFAULT_OUT_DIR = 'tw-fuse'
const WATCH_DEBOUNCE_MS = 100
const ISSUE_PATH_WIDTH = 28
const YES = /^(y|yes)?$/i
const COVERAGE_LABELS = [
  ['mapped', 'mapped '],
  ['derived', 'derived'],
  ['unsupported', 'ignored'],
] as const

type ThemeSources = { theme: ThemeInput; extensions: Record<string, unknown> }
type Generation = ThemeSources & {
  dir: string
  ctx: Context
  project: Project
  config: Config
  adapter: Adapter
  tokens: ResolvedTokens
  layers: ReturnType<typeof resolveLayers>
}

const errorIssue = (path: string, message: string): Issue => ({ level: 'error', path, message })
const hasError = (issues: Issue[]) => issues.some(issue => issue.level === 'error')

function report(io: Io, issues: Issue[]) {
  const errors = issues.filter(issue => issue.level === 'error')
  io.log(`✖ ${errors.length} error${errors.length === 1 ? '' : 's'}, nothing written`)
  for (const issue of errors) {
    io.log(`  ${issue.path.padEnd(ISSUE_PATH_WIDTH)} ${issue.message}`)
  }
}

async function confirmInstall(io: Io, commands: string[]): Promise<boolean> {
  if (io.yes) {
    return true
  }

  if (!io.isTTY) {
    return false
  }

  const question = commands.length > 1 ? 'Run these now? (Y/n)' : 'Run this now? (Y/n)'

  return YES.test((await io.ask(question)).trim())
}

export async function runInstall(io: Io, title: string, commands: string[]): Promise<number> {
  if (commands.length === 0) {
    return 0
  }

  io.log(title)
  for (const command of commands) {
    io.log(`  ${command}`)
  }

  if (!io.install || !(await confirmInstall(io, commands))) {
    return 0
  }

  for (const command of commands) {
    const code = await io.run(command)
    if (code !== 0) {
      io.log(`✖ "${command}" failed (exit ${code})`)
      return code
    }
  }

  return 0
}

function pickedSummary(tokens: ResolvedTokens, mode: Mode): string {
  const paletteOf = (color: string) => tokens.palette[color]
  const grayStep = (hex: string) =>
    Object.entries(tokens.palettes[tokens.palette.gray]).find(([, value]) => value === hex)?.[0] ??
    hex
  const sets = Object.entries(tokens.color[mode].sets).map(([name, set]) => {
    const foreground = set.foreground === WHITE ? 'white' : `${paletteOf(name)}-950`
    return `${name} ${paletteOf(name)}-${tokens.step[mode][name]} + ${foreground}`
  })

  const { neutral } = tokens.color[mode]

  return [
    ...sets,
    `muted text ${paletteOf('gray')}-${grayStep(neutral.mutedForeground)}`,
    `input ${paletteOf('gray')}-${grayStep(neutral.input)}`,
  ].join(' · ')
}

// The theme is written in the config, or is the path of a DTCG file: one source, never merged
function readThemeSources(dir: string, config: Config, ctx: Context, issues: Issue[]) {
  const extensions = { ...config.extensions }
  if (typeof config.theme !== 'string') {
    return { theme: config.theme ?? {}, extensions }
  }

  const path = config.theme
  // a folder or an unreadable file throws: reported like a broken file
  try {
    const text = ctx.fs.read(resolve(dir, path))
    if (text === null) {
      issues.push(errorIssue('theme', `file ${path} not found (a path to a DTCG token file)`))
      return { theme: {}, extensions }
    }

    const dtcg = readDtcg(JSON.parse(text))
    issues.push(...dtcg.issues.map(issue => ({ ...issue, path: `${path}: ${issue.path}` })))

    return { theme: dtcg.theme, extensions }
  } catch (error) {
    issues.push(errorIssue('theme', `cannot read ${path}: ${(error as Error).message}`))
    return { theme: {}, extensions }
  }
}

function prepare(dir: string, ctx: Context, project: Project, config: Config): Generation | null {
  const issues: Issue[] = []
  const sources = readThemeSources(dir, config, ctx, issues)

  const adapter = ctx.adapters[config.library]
  if (config.ssr === 'next' && !adapter.runtimeEntry.next) {
    issues.push(errorIssue('ssr', `ssr 'next' is not supported for ${config.library} yet`))
  }

  const layers = resolveLayers(config.layers, adapter.layer)
  issues.push(...layers.issues)

  const read = readTokens({
    theme: sources.theme,
    tailwind: parseTailwindTheme(project.tailwind!.themeCss),
    extensions: sources.extensions[config.library] as Record<string, unknown>,
  })

  issues.push(...read.issues)
  if (adapter.validate) {
    issues.push(...adapter.validate(read.draft))
  }

  if (!read.tokens || hasError(issues)) {
    report(ctx.io, issues)
    return null
  }

  return { ...sources, dir, ctx, project, config, adapter, tokens: read.tokens, layers }
}

async function prebuildSsrCss({ adapter, config, tokens, dir, ctx }: Generation) {
  if (config.ssr !== 'next' || !adapter.ssrCss) {
    return ''
  }

  try {
    return await adapter.ssrCss(adapter.translate(tokens), dir)
  } catch (error) {
    const message =
      `cannot prebuild ${config.library}'s variables for server rendering: ` +
      (error as Error).message
    report(ctx.io, [errorIssue('ssr', message)])

    return null
  }
}

// Writes the three files; returns the library the previous theme.ts was generated for
function writeOutputs(generation: Generation, ssrCss: string): string | null {
  const { dir, ctx, config, adapter, tokens, layers, extensions } = generation
  const outDir = resolve(dir, config.outDir ?? DEFAULT_OUT_DIR)
  const themeFile = join(outDir, OUTPUT_FILES.theme)
  const previousText = ctx.fs.read(themeFile)
  const previous =
    previousText === null ? null : readHeaderLibrary(previousText, Object.keys(ctx.adapters))

  const cssHeader = header(config.library, VERSION, 'block')
  const css = emitCss(tokens, layers.order, cssHeader, { ...adapter.css, ssr: ssrCss })
  const layerOrder = layerStatement(layers.order)

  ctx.fs.mkdir(outDir)
  ctx.fs.write(join(outDir, OUTPUT_FILES.css), css)
  ctx.fs.write(
    themeFile,
    emitThemeTs(adapter, tokens, extensions[config.library], VERSION, layerOrder),
  )

  const provider = emitProviderTsx(adapter, config.ssr ?? false, VERSION)
  ctx.fs.write(join(outDir, OUTPUT_FILES.provider), provider)

  return previous
}

function reportTheme({ ctx, tokens, layers }: Generation) {
  const colors = Object.keys(tokens.color.light.sets)
    .map(color => `${color} ${tokens.palette[color]}`)
    .join(' · ')
  ctx.io.log(`✔ theme    ${colors} · gray ${tokens.palette.gray}`)
  ctx.io.log(`           light  ${pickedSummary(tokens, 'light')}`)
  ctx.io.log(`           dark   ${pickedSummary(tokens, 'dark')}`)
  ctx.io.log('           WCAG   text ≥ 4.5:1 and controls ≥ 3:1 in both modes')
  ctx.io.log(`✔ layers   ${layers.order.join(', ')}`)
  for (const note of layers.notes) {
    ctx.io.log(`  note: ${note}`)
  }
}

function reportCoverage({ ctx, adapter }: Generation) {
  ctx.io.log(`Coverage for ${adapter.name}`)

  const coverage = Object.entries(adapter.coverage)
  for (const [kind, label] of COVERAGE_LABELS) {
    const keys = coverage.filter(([, level]) => level === kind).map(([key]) => key)
    if (keys.length) {
      ctx.io.log(`  ${label}   ${keys.join(', ')}`)
    }
  }
}

function reportWritten(
  { ctx, config, extensions }: Generation,
  previous: string | null,
  afterInit: boolean,
) {
  const { io } = ctx
  const unused = Object.keys(extensions).filter(library => library !== config.library)
  for (const library of unused) {
    io.log(`! extensions.${library}   not used by ${config.library} (kept)`)
  }

  for (const file of Object.values(OUTPUT_FILES)) {
    io.log(`✔ ${join(config.outDir ?? DEFAULT_OUT_DIR, file)}`)
  }

  // init wires the CSS entry itself and names the provider step
  if (previous || afterInit) {
    return
  }

  const outDir = config.outDir ?? DEFAULT_OUT_DIR
  io.log('Add once:')
  io.log(
    `  your CSS entry   @import "<path to>/${outDir}/tw-fuse.css";   (instead of @import "tailwindcss")`,
  )

  io.log('  your app root    <FuseProvider><App /></FuseProvider>')
}

function checkInstalled(generation: Generation, needed: Record<string, string>) {
  const { dir, ctx, project } = generation
  const found = Object.entries(needed).map(([name, range]) => ({
    name,
    range,
    installed: findInstalled(ctx.fs, dir, name),
  }))

  const absent = found.filter(entry => !entry.installed).map(entry => entry.name)
  if (absent.length) {
    ctx.io.log(`! ${absent.join(', ')} not installed:`)

    const commands = installCommands(detectPackageManager(project.files), needed, [])
    for (const command of commands) {
      ctx.io.log(`  ${command}`)
    }
  }

  for (const { name, range, installed } of found) {
    if (installed && !inRange(installed.version, range)) {
      ctx.io.log(`! ${name} ${installed.version} is outside the supported range ${range}`)
    }
  }
}

async function offerPackages(generation: Generation, previous: string | null): Promise<number> {
  const { ctx, project, config, adapter } = generation
  const nextPackages: Record<string, string> | undefined =
    config.ssr === 'next' ? adapter.nextPackages : {}
  const needed = { ...adapter.packages, ...nextPackages }
  // read from package.json, not the header, so a declined or failed removal is offered again
  const others = Object.values(ctx.adapters)
    .filter(other => other.name !== config.library)
    .flatMap(other => Object.keys({ ...other.packages, ...other.nextPackages }))
  const leftover = [...new Set(others)].filter(
    name => name in project.dependencies && !(name in needed),
  )

  if (!leftover.length) {
    checkInstalled(generation, needed)
    return 0
  }

  const title =
    previous && previous !== config.library
      ? `Library changed: ${previous} → ${config.library}`
      : `Packages of another library are still installed (${config.library} is in use):`
  const commands = installCommands(detectPackageManager(project.files), needed, leftover)

  return runInstall(ctx.io, title, commands)
}

export async function generate(
  dir: string,
  ctx: Context,
  { afterInit = false }: { afterInit?: boolean } = {},
): Promise<number> {
  const project = readProject(ctx.fs, dir)
  const missing = prerequisites(project)
  if (missing.length) {
    for (const problem of missing) {
      ctx.io.log(`✖ ${problem}`)
    }

    return 1
  }

  const loaded = await loadConfig(dir, ctx)
  if (!loaded.config) {
    report(ctx.io, loaded.issues)
    return 1
  }

  const generation = prepare(dir, ctx, project, loaded.config)
  if (!generation) {
    return 1
  }

  const ssrCss = await prebuildSsrCss(generation)
  if (ssrCss === null) {
    return 1
  }

  const previous = writeOutputs(generation, ssrCss)
  reportTheme(generation)
  reportCoverage(generation)
  reportWritten(generation, previous, afterInit)

  return afterInit ? 0 : offerPackages(generation, previous)
}

// watches folders, not files, so rename-on-save is seen
async function watchTargets(dir: string, ctx: Context): Promise<string[]> {
  const { config } = await loadConfig(dir, ctx)
  const themeFile = typeof config?.theme === 'string' ? [resolve(dir, config.theme)] : []
  return [join(dir, CONFIG_FILE), ...themeFile]
}

export async function watch(dir: string, ctx: Context, signal: AbortSignal): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined
  // an unexpected throw is reported, never left to kill the watcher
  const regenerate = () => {
    generate(dir, ctx).catch((error: Error) => ctx.io.log(`✖ ${error.message}`))
  }

  await generate(dir, ctx)

  const files = await watchTargets(dir, ctx)
  for (const folder of new Set(files.map(file => dirname(file)))) {
    const names = new Set(
      files.filter(file => dirname(file) === folder).map(file => basename(file)),
    )

    const onChange = (name: string) => {
      if (!names.has(name)) {
        return
      }

      clearTimeout(timer)
      timer = setTimeout(regenerate, WATCH_DEBOUNCE_MS)
    }

    ctx.fs.watch(folder, onChange, signal)
  }

  ctx.io.log('watching for changes (Ctrl+C to stop)')

  const stop = (done: () => void) => {
    clearTimeout(timer)
    done()
  }

  await new Promise<void>(done =>
    signal.addEventListener('abort', () => stop(done), { once: true }),
  )
}
