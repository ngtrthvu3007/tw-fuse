import { basename, dirname, join, relative, resolve } from 'node:path'
import {
  contrastFailures,
  dtcgPath,
  emitCss,
  layerStatement,
  parseTailwindTheme,
  readDtcg,
  readTokens,
  resolveLayers,
  WHITE,
} from '../core/index.ts'

import { CONFIG_FILE, loadConfig } from './config.ts'
import {
  editedByHand,
  emitProviderTsx,
  emitThemeTs,
  header,
  OUTPUT_FILES,
  readHeaderLibrary,
  seal,
} from './emit.ts'
import { detectPackageManager, installCommands } from './install.ts'
import type { Context, Io } from './context.ts'
import {
  findInstalled,
  inRange,
  prerequisites,
  printRequestTimeStep,
  readProject,
  type Project,
} from './project.ts'
import type { Adapter } from '../adapters/index.ts'
import type { Config } from '../config.ts'
import type { Issue, Mode, ResolvedTokens, ThemeInput } from '../types.ts'

import pkg from '../../package.json' with { type: 'json' }

export const VERSION: string = pkg.version
export const DEFAULT_OUT_DIR = 'tw-fuse'
const WATCH_DEBOUNCE_MS = 100
const ISSUE_PATH_WIDTH = 28
const YES = /^(y|yes)?$/i
const MIDDLE_STEP = '500'
const COVERAGE_LABELS = [
  ['mapped', 'mapped '],
  ['derived', 'derived'],
  ['unsupported', 'ignored'],
] as const

type ThemeSources = { theme: ThemeInput; extensions: Record<string, unknown> }
type Generation = ThemeSources & {
  warnings: Issue[]
  dir: string
  ctx: Context
  project: Project
  config: Config
  adapter: Adapter
  tokens: ResolvedTokens
  layers: ReturnType<typeof resolveLayers>
}

const errorIssue = (path: string, message: string): Issue => ({ level: 'error', path, message })
// git checks files out with CRLF on Windows
const readGenerated = (ctx: Context, path: string) =>
  ctx.fs.read(path)?.replaceAll('\r\n', '\n') ?? null

const hasError = (issues: Issue[]) => issues.some(issue => issue.level === 'error')

const issueLine = (issue: Issue) => `${issue.path.padEnd(ISSUE_PATH_WIDTH)} ${issue.message}`

function printWarnings(io: Io, issues: Issue[]) {
  for (const issue of issues.filter(entry => entry.level === 'warning')) {
    io.log(`! ${issueLine(issue)}`)
  }
}

function report(io: Io, issues: Issue[]) {
  const errors = issues.filter(issue => issue.level === 'error')
  io.log(`✖ ${errors.length} error${errors.length === 1 ? '' : 's'}, nothing written`)
  for (const issue of errors) {
    io.log(`  ${issueLine(issue)}`)
  }

  printWarnings(io, issues)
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

// false for a hex an override sets
const isStep = (tokens: ResolvedTokens, mode: Mode, name: string) =>
  tokens.palettes[tokens.palette[name]][tokens.step[mode][name]] ===
  tokens.color[mode].sets[name].DEFAULT

function pickedSummary(tokens: ResolvedTokens, mode: Mode): string {
  const paletteOf = (color: string) => tokens.palette[color]
  const grayStep = (hex: string) =>
    Object.entries(tokens.palettes[tokens.palette.gray]).find(([, value]) => value === hex)?.[0] ??
    hex
  const sets = Object.entries(tokens.color[mode].sets).map(([name, set]) => {
    const foreground = set.foreground === WHITE ? 'white' : `${paletteOf(name)}-950`
    const fill = isStep(tokens, mode, name)
      ? `${paletteOf(name)}-${tokens.step[mode][name]}`
      : set.DEFAULT
    return `${name} ${fill} + ${foreground}`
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

// A token file's issues are named as the file writes them
const inThemeFile = (config: Config, issues: Issue[]) =>
  typeof config.theme === 'string'
    ? issues.map(issue => ({ ...issue, path: `${config.theme}: ${dtcgPath(issue.path)}` }))
    : issues

function prepare(
  dir: string,
  ctx: Context,
  project: Project,
  { config, issues: configIssues }: { config: Config; issues: Issue[] },
): Generation | null {
  const issues: Issue[] = [...configIssues]
  const sources = readThemeSources(dir, config, ctx, issues)

  const adapter = ctx.adapters[config.library]
  if (config.ssr === 'next' && !adapter.runtimeEntry.next) {
    issues.push(errorIssue('ssr', `ssr 'next' is not supported for ${config.library} yet`))
  }

  const layers = resolveLayers(config.layers, adapter.layer)
  issues.push(...layers.issues)

  const extensions = sources.extensions[config.library] as Record<string, unknown> | undefined
  const tailwind = parseTailwindTheme(project.tailwind!.themeCss)
  const read = readTokens({ theme: sources.theme, tailwind, extensions })

  issues.push(...inThemeFile(config, read.issues))
  if (!read.tokens || hasError(issues)) {
    report(ctx.io, issues)
    return null
  }

  issues.push(...(adapter.check?.(read.tokens, extensions) ?? []))

  return {
    ...sources,
    warnings: issues,
    dir,
    ctx,
    project,
    config,
    adapter,
    tokens: read.tokens,
    layers,
  }
}

async function prebuildSsrCss({ adapter, config, tokens, dir, ctx, extensions }: Generation) {
  if (config.ssr !== 'next' || !adapter.ssrCss) {
    return ''
  }

  try {
    const own = extensions[config.library] as Record<string, unknown> | undefined
    return await adapter.ssrCss(adapter.translate(tokens), dir, own)
  } catch (error) {
    const message =
      `cannot prebuild ${config.library}'s variables for server rendering: ` +
      (error as Error).message
    report(ctx.io, [errorIssue('ssr', message)])

    return null
  }
}

// The three files, sealed so a later generate can tell a hand edit
function buildOutputs(generation: Generation, ssrCss: string): Map<string, string> {
  const { dir, config, adapter, tokens, layers, extensions } = generation
  const outDir = resolve(dir, config.outDir ?? DEFAULT_OUT_DIR)
  const cssHeader = header(config.library, VERSION, 'block')
  const library = { ...adapter.css, motion: adapter.motion, ssr: ssrCss }
  const css = emitCss(tokens, layers.order, cssHeader, library)
  const theme = emitThemeTs(
    adapter,
    tokens,
    extensions[config.library],
    VERSION,
    layerStatement(layers.order),
  )
  const provider = emitProviderTsx(adapter, config.ssr ?? false, VERSION, config.defaultMode)

  return new Map([
    [join(outDir, OUTPUT_FILES.css), seal(css, 'block')],
    [join(outDir, OUTPUT_FILES.theme), seal(theme, 'line')],
    [join(outDir, OUTPUT_FILES.provider), seal(provider, 'line')],
  ])
}

function previousLibrary({ dir, ctx, config }: Generation): string | null {
  const text = ctx.fs.read(join(resolve(dir, config.outDir ?? DEFAULT_OUT_DIR), OUTPUT_FILES.theme))

  return text === null ? null : readHeaderLibrary(text, Object.keys(ctx.adapters))
}

function writeOutputs({ dir, ctx, config }: Generation, outputs: Map<string, string>) {
  ctx.fs.mkdir(resolve(dir, config.outDir ?? DEFAULT_OUT_DIR))
  for (const [path, text] of outputs) {
    const old = readGenerated(ctx, path)
    if (old !== null && editedByHand(old)) {
      ctx.io.log(
        `! ${relative(dir, path)} was edited by hand: replaced (change ${CONFIG_FILE} instead)`,
      )
    }

    ctx.fs.write(path, text)
  }
}

// --check: what generate would write, against what is there; nothing is written
function checkOutputs({ dir, ctx }: Generation, outputs: Map<string, string>): number {
  const stale = [...outputs].filter(([path, text]) => readGenerated(ctx, path) !== text)
  for (const [path] of stale) {
    ctx.io.log(`✖ ${relative(dir, path)} is out of date: run npx tw-fuse generate`)
  }

  if (!stale.length) {
    ctx.io.log('✔ the generated files match the config')
  }

  return stale.length ? 1 : 0
}

// A user's own palette is their brand: say when its 500 was not readable enough to be the fill
function stepNotes(tokens: ResolvedTokens): string[] {
  return Object.keys(tokens.color.light.sets).flatMap(name => {
    const palette = tokens.palette[name]
    if (!tokens.ownPalettes.includes(palette)) {
      return []
    }

    return (['light', 'dark'] as const)
      .filter(mode => isStep(tokens, mode, name) && tokens.step[mode][name] !== MIDDLE_STEP)
      .map(
        mode =>
          `${name} uses ${palette}-${tokens.step[mode][name]} in ${mode}: ${palette}-${MIDDLE_STEP} is under 4.5:1 ` +
          `as text on the page or its tint, or with its foreground; ` +
          `override.${mode}.${name}.DEFAULT = '${palette}.${MIDDLE_STEP}' forces it`,
      )
  })
}

function reportTheme({ ctx, tokens, layers, warnings }: Generation) {
  const colors = Object.keys(tokens.color.light.sets)
    .map(color => `${color} ${tokens.palette[color]}`)
    .join(' · ')
  ctx.io.log(`✔ theme    ${colors} · gray ${tokens.palette.gray}`)
  ctx.io.log(`           light  ${pickedSummary(tokens, 'light')}`)
  ctx.io.log(`           dark   ${pickedSummary(tokens, 'dark')}`)
  const failures = contrastFailures(tokens)
  if (failures.length) {
    ctx.io.log('! WCAG     below the minimum after your overrides:')
    for (const failure of failures) {
      ctx.io.log(`             ${failure}`)
    }
  } else {
    ctx.io.log('           WCAG   text ≥ 4.5:1 and controls ≥ 3:1 in both modes')
  }

  for (const note of stepNotes(tokens)) {
    ctx.io.log(`  note: ${note}`)
  }

  ctx.io.log(`✔ layers   ${layers.order.join(', ')}`)
  for (const note of layers.notes) {
    ctx.io.log(`  note: ${note}`)
  }

  printWarnings(ctx.io, warnings)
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

// Names the packages that are missing or out of range; true when one is missing
function checkInstalled(generation: Generation): boolean {
  const { dir, ctx, project } = generation
  const needed = neededPackages(generation)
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

  return absent.length > 0
}

const neededPackages = ({ config, adapter }: Generation): Record<string, string> => ({
  ...adapter.packages,
  ...(config.ssr === 'next' ? adapter.nextPackages : {}),
})

// After a library switch: the old packages out, the new ones in; 0 when there is nothing to swap
async function swapPackages(generation: Generation, previous: string | null): Promise<number> {
  const { ctx, project, config } = generation
  const needed = neededPackages(generation)
  // read from package.json, not the header, so a declined or failed removal is offered again
  const others = Object.values(ctx.adapters)
    .filter(other => other.name !== config.library)
    .flatMap(other => Object.keys({ ...other.packages, ...other.nextPackages }))
  const leftover = [...new Set(others)].filter(
    name => name in project.dependencies && !(name in needed),
  )

  if (!leftover.length) {
    return 0
  }

  const title =
    previous && previous !== config.library
      ? `Library changed: ${previous} → ${config.library}`
      : `Packages of another library are still installed (${config.library} is in use):`

  return runInstall(
    ctx.io,
    title,
    installCommands(detectPackageManager(project.files), needed, leftover),
  )
}

// Everything generate reads, checked; null once the problems are printed
async function load(dir: string, ctx: Context): Promise<Generation | null> {
  const project = readProject(ctx.fs, dir)
  const missing = prerequisites(project)
  for (const problem of missing) {
    ctx.io.log(`✖ ${problem}`)
  }

  const loaded = missing.length ? null : await loadConfig(dir, ctx)
  if (loaded && !loaded.config) {
    report(ctx.io, loaded.issues)
  }

  return loaded?.config ? prepare(dir, ctx, project, { ...loaded, config: loaded.config }) : null
}

export async function generate(
  dir: string,
  ctx: Context,
  { afterInit = false, check = false }: { afterInit?: boolean; check?: boolean } = {},
): Promise<number> {
  const generation = await load(dir, ctx)
  if (!generation) {
    return 1
  }

  // before anything is built: antd's server-render CSS needs the antd the switch installs
  const previous = previousLibrary(generation)
  const swapped = afterInit || check ? 0 : await swapPackages(generation, previous)
  if (swapped !== 0) {
    return swapped
  }

  const ssrCss = await prebuildSsrCss(generation)
  if (ssrCss === null) {
    checkInstalled(generation)
    return 1
  }

  const outputs = buildOutputs(generation, ssrCss)
  if (check) {
    printWarnings(ctx.io, generation.warnings)
    return checkOutputs(generation, outputs)
  }

  writeOutputs(generation, outputs)
  reportTheme(generation)
  reportCoverage(generation)
  reportWritten(generation, previous, afterInit)
  if (!afterInit && previous !== generation.config.library) {
    printRequestTimeStep(dir, ctx, generation.adapter)
  }

  // exit 1 while the library is missing, so CI stops instead of building without it
  return !afterInit && checkInstalled(generation) ? 1 : 0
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
