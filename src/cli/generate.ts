import { basename, dirname, join, relative, resolve } from 'node:path'
import {
  contrastFailures,
  DEFAULT_SPACING,
  dtcgPath,
  emitCss,
  hiddenTints,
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
  readProject,
  requestTimeStep,
  type Project,
  shown,
} from './project.ts'
import type { Adapter } from '../adapters/index.ts'
import type { Config } from '../config.ts'
import {
  isPlain,
  MODES,
  type Issue,
  type Mode,
  type ResolvedTokens,
  type ThemeInput,
} from '../types.ts'

import pkg from '../../package.json' with { type: 'json' }

export const VERSION: string = pkg.version
export const DEFAULT_OUT_DIR = 'tw-fuse'
const WATCH_DEBOUNCE_MS = 100
const ISSUE_PATH_WIDTH = 28
const YES = /^(y|yes)?$/i
const ESC = '\x1b['
const MIDDLE_STEP = '500'
const COVERAGE_WIDTH = 15
const COVERAGE_LABELS = [
  ['mapped', 'mapped'],
  ['derived', 'derived'],
  ['unsupported', 'Tailwind only'],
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

/** --yes says yes, no terminal says no, a terminal is asked (Enter is yes). */
export async function confirm(io: Io, question: string): Promise<boolean> {
  if (io.yes) {
    return true
  }

  if (!io.isTTY) {
    return false
  }

  return YES.test((await io.ask(`${question} (Y/n)`)).trim())
}

// bold cyan: the part the user acts on, when the terminal shows colour
const strong = (io: Io, text: string) => (io.color ? `${ESC}1;36m${text}${ESC}0m` : text)

/** What is left for the user after a run: warnings, then numbered next steps. */
export type Followup = { warnings: string[]; steps: string[] }

export function printSection(io: Io, title: string, lines: string[]) {
  if (!lines.length) {
    return
  }

  io.log('')
  io.log(title)
  for (const line of lines) {
    io.log(`  ${line}`)
  }
}

export function printFollowup(io: Io, { warnings, steps }: Followup) {
  printSection(
    io,
    'Warnings',
    warnings.map(warning => `! ${warning}`),
  )
  const numbered = [...new Set(steps)].flatMap((step, index) =>
    step
      .split('\n')
      .map((line, at) => (at ? `   ${line}` : `${strong(io, `${index + 1}.`)} ${line}`)),
  )
  printSection(io, strong(io, 'Next steps'), numbered.length ? numbered : ['Nothing to do.'])
}

// Commands not run (--no-install, no terminal, declined, failed) become next steps
export async function runInstall(io: Io, commands: string[], steps: string[]): Promise<number> {
  const question = commands.length > 1 ? 'Run these now?' : 'Run this now?'
  if (!io.install || !(await confirm(io, question))) {
    steps.push(...commands)
    return 0
  }

  for (const [index, command] of commands.entries()) {
    const code = await io.run(command)
    if (code !== 0) {
      io.log(`✖ "${command}" failed (exit ${code})`)
      steps.push(...commands.slice(index))
      return code
    }
  }

  return 0
}

// false for a hex an override sets
const isStep = (tokens: ResolvedTokens, mode: Mode, name: string) =>
  tokens.palettes[tokens.palette[name]][tokens.step[mode][name]] ===
  tokens.color[mode].sets[name].DEFAULT

// A palette made from a role's own colour (a hex) is named after that colour, not the role
const isOwnRole = (tokens: ResolvedTokens, name: string) =>
  tokens.palette[name] === name && tokens.ownPalettes.includes(name)

const paletteLabel = (tokens: ResolvedTokens, name: string) =>
  isOwnRole(tokens, name)
    ? `your colour ${tokens.palettes[name][MIDDLE_STEP]}`
    : tokens.palette[name]

const stepLabel = (tokens: ResolvedTokens, name: string, step: string) =>
  isOwnRole(tokens, name) ? `step ${step}` : `${tokens.palette[name]}-${step}`

function themeRows(tokens: ResolvedTokens): string[][] {
  const fill = (mode: Mode, name: string) => {
    const set = tokens.color[mode].sets[name]
    const step = tokens.step[mode][name]
    const picked = isStep(tokens, mode, name) ? stepLabel(tokens, name, step) : set.DEFAULT
    const foreground = set.foreground === WHITE ? 'white' : stepLabel(tokens, name, '950')
    return `${picked} + ${foreground}`
  }
  const gray = (mode: Mode, key: 'mutedForeground' | 'input') => {
    const hex = tokens.color[mode].neutral[key]
    const scale = tokens.palettes[tokens.palette.gray]
    const step = Object.entries(scale).find(([, value]) => value === hex)?.[0]
    return step ? stepLabel(tokens, 'gray', step) : hex
  }
  const neutral = (label: string, key: 'mutedForeground' | 'input') => [
    label,
    paletteLabel(tokens, 'gray'),
    ...MODES.map(mode => gray(mode, key)),
  ]
  const sets = Object.keys(tokens.color.light.sets).map(name => [
    name,
    paletteLabel(tokens, name),
    ...MODES.map(mode => fill(mode, name)),
  ])

  return [
    ['', 'palette', ...MODES],
    ...sets,
    neutral('muted text', 'mutedForeground'),
    neutral('input', 'input'),
  ]
}

export function table(rows: string[][]): string[] {
  const widths = rows[0].map((_, column) => Math.max(...rows.map(row => row[column].length)))
  return rows.map(row =>
    row
      .map((cell, column) => cell.padEnd(widths[column]))
      .join('  ')
      .trimEnd(),
  )
}

// The theme is written in the config, or is the path of a DTCG file: one source, never merged
function readThemeSources(dir: string, config: Config, ctx: Context, issues: Issue[]) {
  const extensions: Record<string, unknown> = { ...config.extensions }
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

// Another library's options would only fail the project's tsc in the generated theme.ts
const foreignExtensions = (
  extensions: Record<string, unknown>,
  { library }: Config,
  adapter: Adapter,
) =>
  Object.keys(extensions)
    .filter(key => key !== library)
    .map(key =>
      errorIssue(
        `extensions.${key}`,
        `not read with library '${library}': move what still applies into extensions.${library} ` +
          `(${library}'s ${adapter.types.extensions}), then delete extensions.${key}`,
      ),
    )

// Another library's theme under this library's key, by what only that library's theme has: NotOtherThemes
// flags it in the editor, but generate runs without tsc
function foreignTheme(extensions: unknown, adapter: Adapter, adapters: Record<string, Adapter>) {
  if (!isPlain(extensions)) {
    return []
  }

  const takes = adapter.themeMarks?.shape ?? adapter.types.extensions
  return Object.values(adapters)
    .filter(other => other.name !== adapter.name)
    .flatMap(other =>
      (other.themeMarks?.find(extensions) ?? []).map(path =>
        errorIssue(
          `extensions.${adapter.name}.${path}`,
          `looks like ${other.name}'s theme: ${adapter.name} takes ${takes}`,
        ),
      ),
    )
}

// What the config asks of its library that the library cannot take
function libraryIssues(
  extensions: Record<string, unknown>,
  config: Config,
  adapters: Record<string, Adapter>,
) {
  const adapter = adapters[config.library]
  const ssr =
    config.ssr === 'next' && !adapter.runtimeEntry.next
      ? [errorIssue('ssr', `ssr 'next' is not supported for ${config.library} yet`)]
      : []
  return [
    ...foreignExtensions(extensions, config, adapter),
    ...foreignTheme(extensions[config.library], adapter, adapters),
    ...ssr,
  ]
}

// breakpoints: 'library' puts the library's in place of Tailwind's
const libraryBreakpoints = ({ config, adapter }: { config: Config; adapter: Adapter }) =>
  config.breakpoints === 'library' ? adapter.breakpoints : undefined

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
  issues.push(...libraryIssues(sources.extensions, config, ctx.adapters))

  const layers = resolveLayers(config.layers, adapter.layer)
  issues.push(...layers.issues)

  const extensions = sources.extensions[config.library] as Record<string, unknown> | undefined
  const tailwind = parseTailwindTheme(project.tailwind!.themeCss)
  const read = readTokens({
    theme: sources.theme,
    tailwind,
    extensions,
    motion: adapter.motion,
    breakpoints: libraryBreakpoints({ config, adapter }),
  })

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
  const library = {
    ...adapter.css,
    breakpoints: libraryBreakpoints(generation),
    ssr: ssrCss,
  }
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

function writeOutputs(
  { dir, ctx, config }: Generation,
  outputs: Map<string, string>,
  warnings: string[],
) {
  ctx.fs.mkdir(resolve(dir, config.outDir ?? DEFAULT_OUT_DIR))
  for (const [path, text] of outputs) {
    const old = readGenerated(ctx, path)
    if (old !== null && editedByHand(old)) {
      warnings.push(`${shown(dir, path)}  edited by hand, replaced: change ${CONFIG_FILE} instead`)
    }

    ctx.fs.write(path, text)
  }
}

// --check: what generate would write, against what is there; nothing is written
function checkOutputs({ dir, ctx }: Generation, outputs: Map<string, string>): number {
  const stale = [...outputs].filter(([path, text]) => readGenerated(ctx, path) !== text)
  for (const [path] of stale) {
    ctx.io.log(`✖ ${shown(dir, path)} is out of date: run npx tw-fuse generate`)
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

    return MODES.filter(
      mode => isStep(tokens, mode, name) && tokens.step[mode][name] !== MIDDLE_STEP,
    ).map(
      mode =>
        `${name} uses ${stepLabel(tokens, name, tokens.step[mode][name])} in ${mode}: ` +
        `${stepLabel(tokens, name, MIDDLE_STEP)} is under 4.5:1 ` +
        `as text on the page or its tint, or with its foreground; ` +
        `override.${mode}.${name}.DEFAULT = '${palette}.${MIDDLE_STEP}' forces it`,
    )
  })
}

function themeNotes(generation: Generation): string[] {
  const { tokens, adapter } = generation
  const notes = stepNotes(tokens)
  const breakpoints = Object.entries(libraryBreakpoints(generation) ?? {})
  if (breakpoints.length) {
    const widths = breakpoints.map(([name, px]) => `${name} ${px}px`).join(', ')
    notes.push(`breakpoints: ${adapter.name}'s replace Tailwind's: ${widths}`)
  }

  if (tokens.spacing !== DEFAULT_SPACING) {
    const ignored = adapter.coverage.spacing === 'unsupported' ? `; ${adapter.name} ignores it` : ''
    notes.push(
      `spacing ${tokens.spacing}px rescales every Tailwind utility ` +
        `(p-*, w-*, max-w-*, leading-*)${ignored}`,
    )
  }

  return notes.map(note => `note: ${note}`)
}

const themeFile = ({ config }: Generation) =>
  typeof config.theme === 'string' ? config.theme : CONFIG_FILE

function reportTheme(generation: Generation, warnings: string[]) {
  const { ctx, tokens } = generation
  const failures = contrastFailures(tokens)
  warnings.push(
    ...[...failures, ...hiddenTints(tokens)].map(
      failure => `${themeFile(generation)}  override: ${failure}: change it`,
    ),
  )
  printSection(ctx.io, 'Theme', [
    ...table(themeRows(tokens)),
    failures.length
      ? 'WCAG: below the minimum after your overrides (see Warnings)'
      : 'WCAG: text ≥ 4.5:1 and controls ≥ 3:1 in both modes',
    ...themeNotes(generation),
  ])
}

function reportLayers({ ctx, layers }: Generation) {
  const notes = layers.notes.map(note => `note: ${note}`)
  printSection(ctx.io, 'Layers', [layers.order.join(', '), ...notes])
}

function reportCoverage(generation: Generation) {
  const { ctx, adapter } = generation
  const breakpoints = libraryBreakpoints(generation) ? 'mapped' : 'unsupported'
  const coverage = Object.entries({ ...adapter.coverage, breakpoints })
  const lines = COVERAGE_LABELS.flatMap(([kind, label]) => {
    const keys = coverage.filter(([, level]) => level === kind).map(([key]) => key)
    const meaning = kind === 'unsupported' ? ` (${adapter.name}'s components keep their own)` : ''
    return keys.length ? [`${label.padEnd(COVERAGE_WIDTH)}${keys.join(', ')}${meaning}`] : []
  })
  printSection(ctx.io, `Coverage for ${adapter.name}`, lines)
}

// file:line of a key the config names once; a token file's issues carry its name already
function warningLine({ dir, ctx, config }: Generation, issue: Issue): string {
  if (typeof config.theme === 'string' && issue.path.startsWith(`${config.theme}: `)) {
    return `${issue.path}: ${issue.message}`
  }

  const key = (issue.path.split('.').at(-1) ?? '').replace(/[*+?^${}()|[\]\\]/g, '\\$&')
  const pattern = new RegExp(`(^|[^\\w$])['"]?${key}['"]?\\s*:`)
  const lines = (ctx.fs.read(join(dir, CONFIG_FILE)) ?? '').split('\n')
  const found = lines.flatMap((line, index) => (pattern.test(line) ? [index + 1] : []))
  const where = found.length === 1 ? `${CONFIG_FILE}:${found[0]}` : CONFIG_FILE

  return `${where}  ${issue.path}: ${issue.message}`
}

function firstSteps({ config }: Generation): string[] {
  const outDir = config.outDir ?? DEFAULT_OUT_DIR
  return [
    `In your CSS entry, replace @import "tailwindcss"; with @import "<path to>/${outDir}/tw-fuse.css";`,
    [
      'Wrap your app root once:',
      `  import { FuseProvider } from '<path to>/${outDir}/provider'`,
      '  <FuseProvider><App /></FuseProvider>',
    ].join('\n'),
  ]
}

function reportWritten({ ctx, config }: Generation) {
  const outDir = config.outDir ?? DEFAULT_OUT_DIR
  const files = Object.values(OUTPUT_FILES).map(file => `✔ ${outDir}/${file}`)
  printSection(ctx.io, 'Files', files)
}

// The Packages section; a missing one is a next step, one outside the range a warning
function reportPackages(generation: Generation, next: Followup): boolean {
  const { dir, ctx, project } = generation
  const needed = neededPackages(generation)
  const pm = detectPackageManager(project.files)
  const absent: string[] = []
  const lines = Object.entries(needed).map(([name, range]) => {
    const installed = findInstalled(ctx.fs, dir, name)
    if (!installed) {
      absent.push(name)
      return `✖ ${name} not installed`
    }

    if (inRange(installed.version, range)) {
      return `✔ ${name} ${installed.version}`
    }

    const fix = installCommands(pm, { [name]: range }, [])[0]
    next.warnings.push(`package.json  ${name} ${installed.version} is outside ${range}: ${fix}`)
    return `! ${name} ${installed.version}, outside ${range}`
  })
  printSection(ctx.io, 'Packages', lines)
  if (absent.length) {
    next.steps.push(...installCommands(pm, needed, []))
  }

  return absent.length > 0
}

const neededPackages = ({ config, adapter }: Generation): Record<string, string> => ({
  ...adapter.packages,
  ...(config.ssr === 'next' ? adapter.nextPackages : {}),
})

// After a library switch: the old packages out, the new ones in; 0 when there is nothing to swap
async function swapPackages(
  generation: Generation,
  previous: string | null,
  steps: string[],
): Promise<number> {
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
      ? `Library switch: ${previous} → ${config.library}`
      : `Packages of another library are still installed (${config.library} is in use)`
  const commands = installCommands(detectPackageManager(project.files), needed, leftover)
  const added = Object.keys(needed).join(', ')
  printSection(ctx.io, title, [`remove  ${leftover.join(', ')}`, `add     ${added}`, ...commands])

  return runInstall(ctx.io, commands, steps)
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

function reportGenerated(
  generation: Generation,
  previous: string | null,
  next: Followup,
  afterInit: boolean,
): number {
  const { dir, ctx, config, adapter, warnings } = generation
  const missing = !afterInit && reportPackages(generation, next)
  reportTheme(generation, next.warnings)
  const issues = warnings.filter(issue => issue.level === 'warning')
  next.warnings.push(...issues.map(issue => warningLine(generation, issue)))
  // init sums up the files itself; layers and coverage can wait for a later generate
  if (afterInit) {
    return 0
  }

  reportLayers(generation)
  reportCoverage(generation)
  reportWritten(generation)
  next.steps.push(...(previous ? [] : firstSteps(generation)))
  if (previous !== config.library) {
    next.steps.push(...requestTimeStep(dir, ctx, adapter))
  }

  printFollowup(ctx.io, next)

  // exit 1 while the library is missing, so CI stops instead of building without it
  return missing ? 1 : 0
}

/** followup: from init, which prints the warnings and next steps itself */
export async function generate(
  dir: string,
  ctx: Context,
  { followup, check = false }: { followup?: Followup; check?: boolean } = {},
): Promise<number> {
  const generation = await load(dir, ctx)
  if (!generation) {
    return 1
  }

  // before anything is built: antd's server-render CSS needs the antd the switch installs
  const next = followup ?? { warnings: [], steps: [] }
  const previous = previousLibrary(generation)
  const swapped = followup || check ? 0 : await swapPackages(generation, previous, next.steps)
  const ssrCss = swapped === 0 ? await prebuildSsrCss(generation) : null
  // a failed prebuild is often the library missing; init prints its own install step and followup
  if (ssrCss === null) {
    if (!followup && swapped === 0) {
      reportPackages(generation, next)
    }

    if (!followup) {
      printFollowup(ctx.io, next)
    }

    return swapped || 1
  }

  const outputs = buildOutputs(generation, ssrCss)
  if (check) {
    printWarnings(ctx.io, generation.warnings)
    return checkOutputs(generation, outputs)
  }

  writeOutputs(generation, outputs, next.warnings)

  return reportGenerated(generation, previous, next, followup !== undefined)
}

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
  // folders, not files, so rename-on-save is seen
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
