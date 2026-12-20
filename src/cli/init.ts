import { join, relative, resolve, sep } from 'node:path'
import { normalizeHex, parseTailwindTheme } from '../core/index.ts'
import { CONFIG_FILE } from './config.ts'
import {
  cssImportPath,
  findCssEntries,
  relativeImport,
  removeTemplateCss,
  rewriteCssEntry,
  templateFont,
} from './css-entry.ts'
import { OUTPUT_FILES } from './emit.ts'
import {
  confirm,
  DEFAULT_OUT_DIR,
  type Followup,
  generate,
  printFollowup,
  printSection,
  runInstall,
  table,
  VERSION,
} from './generate.ts'
import { detectPackageManager, installCommands } from './install.ts'
import type { Context, Io } from './context.ts'
import {
  prerequisites,
  readProject,
  rendersAtRequest,
  requestTimeStep,
  TAILWIND_GUIDE,
  type Project,
} from './project.ts'
import { wireEntry, wireLayout } from './root-file.ts'

const DEFAULT_PRIMARY = 'blue'
const OWN_COLOUR = 'my own colour (#hex)'
const ASK_ATTEMPTS = 3
const PACKAGE_NAME = 'tw-fuse'
// Where the app root usually lives: init adds the provider there, or names it in the step
const ROOT_FILES = [
  'src/main.tsx',
  'src/main.jsx',
  'src/index.tsx',
  'app/layout.tsx',
  'app/layout.jsx',
  'src/app/layout.tsx',
  'src/app/layout.jsx',
  'pages/_app.tsx',
]

// Rules in the CSS entry that win over tw-fuse's: named when init did not remove them
const CSS_CONFLICTS: [rule: string, found: RegExp, why: string][] = [
  ['--color-background', /--color-background\s*:/, "replaces tw-fuse's bg-background"],
  ['--color-foreground', /--color-foreground\s*:/, "replaces tw-fuse's text-foreground"],
  ['--font-sans', /--font-sans\s*:/, "replaces the theme's font"],
  [
    '@media (prefers-color-scheme: dark)',
    /@media\s*\(\s*prefers-color-scheme\s*:\s*dark\s*\)/,
    "follows the OS, not tw-fuse's mode switch",
  ],
  [
    'body',
    /\bbody\s*\{[^}]*\b(?:background|color|font-family|font)\s*:/,
    'sets the page colours or font after tw-fuse',
  ],
  [
    ':root',
    /:root\s*\{[^}]*[\s;{](?:background|color|font)\s*:/,
    'sets colours or a font that html inherits before tw-fuse',
  ],
  [
    'h1 … h6',
    /\bh[1-6]\b[^{};]*\{[^}]*[\s;{](?:color|font|font-size)\s*:/,
    "set colours or sizes that Tailwind's classes cannot change",
  ],
]

type Flags = { library?: string; primary?: string; css?: string }
type Choice = {
  library: string
  primary: string
  cssEntry: string
  next: boolean
  /** generate wrote tw-fuse/: the CSS entry and the root file may point at it */
  generated?: boolean
}
/** what init did, as [file, what], and what is left */
type Report = Followup & { done: [string, string][] }

// A type-only import: the config loads before tw-fuse is installed (npx, --no-install)
const template = (
  { library, primary, next }: Choice,
  font?: string,
) => `import type { Config } from 'tw-fuse'

export default {
  library: '${library}',
  theme: {
    primary: '${primary}',
    colors: { success: 'green', warning: 'amber', info: 'sky' },${font ? `\n    font: '${font.replaceAll("'", '"')}',` : ''}
  },${next ? "\n  ssr: 'next'," : ''}
} satisfies Config
`

const shown = (dir: string, path: string) => relative(dir, path).split(sep).join('/')

// Everything that stops init before it writes anything; the project when all is well
function checkProject(dir: string, ctx: Context): Project | null {
  const project = readProject(ctx.fs, dir)
  const problems = prerequisites(project)
  if (!('tailwindcss' in project.dependencies)) {
    problems.push(`tailwindcss is not in package.json: set up Tailwind first, ${TAILWIND_GUIDE}`)
  }

  if (ctx.fs.exists(join(dir, CONFIG_FILE))) {
    problems.push(`${CONFIG_FILE} already exists; edit it, then run npx tw-fuse generate`)
  }

  for (const problem of problems) {
    ctx.io.log(`✖ ${problem}`)
  }

  return problems.length ? null : project
}

async function askCssEntry(io: Io, entries: string[], names: string[]): Promise<string | null> {
  if (!io.isTTY) {
    io.log(`✖ several CSS files import tailwindcss: ${names.join(', ')}: pass --css <path>`)
    return null
  }

  const picked = await io.select('Which CSS file is your entry?', names)

  return picked === null ? null : entries[names.indexOf(picked)]
}

async function chooseCssEntry(dir: string, ctx: Context, given: string | undefined) {
  const entries = findCssEntries(ctx.fs, dir, resolve(dir, DEFAULT_OUT_DIR))
  if (given !== undefined) {
    const path = resolve(dir, given)
    if (entries.includes(path)) {
      return path
    }

    ctx.io.log(`✖ ${given} does not import tailwindcss`)
    return null
  }

  if (entries.length === 0) {
    ctx.io.log(`✖ no CSS file imports tailwindcss: set up Tailwind first, ${TAILWIND_GUIDE}`)
    return null
  }

  const names = entries.map(entry => shown(dir, entry))

  return entries.length === 1 ? entries[0] : askCssEntry(ctx.io, entries, names)
}

async function chooseLibrary(io: Io, given: string | undefined, libraries: string[]) {
  if (given === undefined && !io.isTTY) {
    io.log(`✖ no terminal to ask: pass --library ${libraries.join('|')}`)
    return null
  }

  const library = given ?? (await io.select('Which library?', libraries))
  if (library === null || libraries.includes(library)) {
    return library
  }

  io.log(`✖ library must be one of ${libraries.join(', ')}`)

  return null
}

async function askOwnColour(io: Io): Promise<string | null> {
  for (let attempt = 0; attempt < ASK_ATTEMPTS; attempt++) {
    const answer = (await io.ask('Your colour (#rrggbb):')).trim()
    if (normalizeHex(answer)) {
      return answer
    }

    io.log(`  '${answer}' is not a #hex colour`)
  }

  io.log('✖ no colour picked: pass --primary <palette or #hex>')

  return null
}

async function choosePrimary(io: Io, given: string | undefined, palettes: string[]) {
  if (given !== undefined) {
    return given
  }

  if (!io.isTTY) {
    return DEFAULT_PRIMARY
  }

  const choices = [...palettes, OWN_COLOUR]
  const picked = await io.select('Primary colour?', choices, palettes.indexOf(DEFAULT_PRIMARY))

  return picked === OWN_COLOUR ? askOwnColour(io) : picked
}

async function chooseTheme(ctx: Context, project: Project, flags: Flags) {
  const library = await chooseLibrary(ctx.io, flags.library, Object.keys(ctx.adapters))
  if (library === null) {
    return null
  }

  const palettes = parseTailwindTheme(project.tailwind!.themeCss).palettes
  const primary = await choosePrimary(ctx.io, flags.primary, Object.keys(palettes))
  if (primary === null) {
    return null
  }

  if (!palettes[primary] && !normalizeHex(primary)) {
    const known = Object.keys(palettes).join(', ')
    ctx.io.log(`✖ '${primary}' is not a Tailwind palette (${known}) or a #hex colour`)
    return null
  }

  return { library, primary }
}

// tw-fuse itself too when init ran through npx; the commands are only shown when they may run
async function installPackages(ctx: Context, project: Project, choice: Choice, report: Report) {
  const self: Record<string, string> =
    PACKAGE_NAME in project.dependencies ? {} : { [PACKAGE_NAME]: `^${VERSION}` }
  const adapter = ctx.adapters[choice.library]
  const packages = { ...adapter.packages, ...(choice.next ? adapter.nextPackages : {}), ...self }
  const commands = installCommands(detectPackageManager(project.files), packages, [])
  if (ctx.io.install) {
    printSection(ctx.io, `Packages for ${choice.library}`, commands)
  }

  const left = report.steps.length
  const code = await runInstall(ctx.io, commands, report.steps)
  if (code === 0 && report.steps.length === left) {
    report.done.push(['packages', `installed ${Object.keys(packages).join(', ')}`])
  }

  return code
}

// Points the CSS entry at tw-fuse.css; once generate failed, only says what to change
async function rewireCssEntry(dir: string, ctx: Context, choice: Choice, report: Report) {
  const { cssEntry } = choice
  const importPath = cssImportPath(cssEntry, resolve(dir, DEFAULT_OUT_DIR))
  const result = rewriteCssEntry(ctx.fs.read(cssEntry) ?? '', importPath)
  const name = shown(dir, cssEntry)
  if ('manual' in result) {
    const reason = 'tw-fuse.css imports Tailwind without them'
    report.warnings.push(
      `${name}  ${result.manual} has options tw-fuse does not support yet (${reason}): ` +
        'left as it is, so tw-fuse.css is not imported',
    )
  } else if (choice.generated) {
    const cleaned = await cleanTemplateCss(ctx, name, result.text)
    ctx.fs.write(cssEntry, cleaned ?? result.text)
    const note = cleaned ? ", without the template's colours and font" : ''
    report.done.push([name, `imports ${importPath}${note}`])
  } else {
    report.steps.push(`In ${name}, replace ${result.line} with @import "${importPath}";`)
  }
}

// The CSS without create-next-app's rules, when the user agrees; null to keep it
async function cleanTemplateCss(ctx: Context, name: string, css: string) {
  const { text, removed } = removeTemplateCss(css)
  const question = `Remove the template CSS in ${name} that overrides tw-fuse (${removed.join(', ')})?`

  return removed.length && (await confirm(ctx.io, question)) ? text : null
}

function warnCssConflicts(dir: string, ctx: Context, cssEntry: string, warnings: string[]) {
  const text = ctx.fs.read(cssEntry) ?? ''
  for (const [rule, pattern, why] of CSS_CONFLICTS) {
    const found = pattern.exec(text)
    if (found) {
      const line = text.slice(0, found.index).split('\n').length
      warnings.push(`${shown(dir, cssEntry)}:${line}  ${rule} ${why}: remove it`)
    }
  }
}

function providerStep(dir: string, root: string | undefined, next: boolean): string {
  const outDir = resolve(dir, DEFAULT_OUT_DIR)
  const from = root
    ? relativeImport(join(dir, root), join(outDir, 'provider'))
    : `<path to>/${shown(dir, outDir)}/provider`
  const title = `Wrap your app root${root ? ` in ${root}` : ''} once:`
  if (!next) {
    const code = [`import { FuseProvider } from '${from}'`, '<FuseProvider><App /></FuseProvider>']
    return [title, ...code.map(line => `  ${line}`)].join('\n')
  }

  // the mode script sets the mode attributes on <html> before React hydrates
  const code = [
    `import { FuseProvider, ModeScript } from '${from}'`,
    '<html suppressHydrationWarning>',
    '  <head><ModeScript /></head>',
    '  <body><FuseProvider>{children}</FuseProvider></body>',
  ]

  return [title, ...code.map(line => `  ${line}`)].join('\n')
}

// The edited root file, or null when its shape is not one init knows
function wiredRoot(dir: string, ctx: Context, choice: Choice, root: string, text: string) {
  const from = relativeImport(join(dir, root), join(resolve(dir, DEFAULT_OUT_DIR), 'provider'))
  if (!choice.next) {
    return wireEntry(text, from)
  }

  const atRequest = rendersAtRequest(dir, ctx, ctx.adapters[choice.library])
  return wireLayout(text, { from, atRequest, typed: root.endsWith('.tsx') })
}

// Adds the provider to the app root when the user agrees; otherwise it stays a next step
async function wireRootFile(dir: string, ctx: Context, choice: Choice, report: Report) {
  const root = ROOT_FILES.find(file => ctx.fs.exists(join(dir, file)))
  const atRequestStep = requestTimeStep(dir, ctx, ctx.adapters[choice.library])
  const text = root ? (ctx.fs.read(join(dir, root)) ?? '') : ''
  if (root && text.includes('FuseProvider')) {
    report.done.push([root, 'has FuseProvider already, left as it is'])
    report.steps.push(...atRequestStep)
    return
  }

  const wired = root && choice.generated ? wiredRoot(dir, ctx, choice, root, text) : null
  const what = choice.next ? 'ModeScript and FuseProvider' : 'FuseProvider'
  if (root && wired && (await confirm(ctx.io, `Add ${what} to ${root}?`))) {
    ctx.fs.write(join(dir, root), wired)
    report.done.push([root, `${what} added`])
    return
  }

  report.steps.push(providerStep(dir, root, choice.next), ...atRequestStep)
}

const summary = (done: Report['done']) => table(done.map(([name, what]) => [`✔ ${name}`, what]))

// After the config is written nothing stops init: what is left becomes the next steps
async function writeAndGenerate(dir: string, ctx: Context, project: Project, choice: Choice) {
  const report: Report = { warnings: [], steps: [], done: [] }
  const font = templateFont(ctx.fs.read(choice.cssEntry) ?? '')
  ctx.fs.write(join(dir, CONFIG_FILE), template(choice, font))
  const fontNote = font ? `, font ${font}` : ''
  report.done.push([
    CONFIG_FILE,
    `library '${choice.library}', primary '${choice.primary}'${fontNote}`,
  ])
  const installed = await installPackages(ctx, project, choice, report)
  const generated = await generate(dir, ctx, { followup: report })
  if (generated === 0) {
    report.done.push([`${DEFAULT_OUT_DIR}/`, Object.values(OUTPUT_FILES).join(', ')])
  } else {
    report.steps.push('Fix the errors above, then run npx tw-fuse generate')
  }

  const after = { ...choice, generated: generated === 0 }
  await rewireCssEntry(dir, ctx, after, report)
  warnCssConflicts(dir, ctx, choice.cssEntry, report.warnings)
  await wireRootFile(dir, ctx, after, report)
  printSection(ctx.io, 'Done', summary(report.done))
  printFollowup(ctx.io, report)

  return generated === 0 ? installed : generated
}

export async function init(dir: string, ctx: Context, flags: Flags): Promise<number> {
  const project = checkProject(dir, ctx)
  const cssEntry = project && (await chooseCssEntry(dir, ctx, flags.css))
  const theme = project && cssEntry && (await chooseTheme(ctx, project, flags))
  if (!project || !cssEntry || !theme) {
    return 1
  }

  const next = 'next' in project.dependencies

  return writeAndGenerate(dir, ctx, project, { ...theme, cssEntry, next })
}
