import { join, relative, resolve, sep } from 'node:path'
import { parseTailwindTheme } from '../core/index.ts'
import { CONFIG_FILE } from './config.ts'
import { cssImportPath, findCssEntries, relativeImport, rewriteCssEntry } from './css-entry.ts'
import { DEFAULT_OUT_DIR, generate, runInstall, VERSION } from './generate.ts'
import { detectPackageManager, installCommands } from './install.ts'
import type { Context, Io } from './context.ts'
import {
  prerequisites,
  printRequestTimeStep,
  readProject,
  TAILWIND_GUIDE,
  type Project,
} from './project.ts'

const DEFAULT_PRIMARY = 'blue'
const ASK_ATTEMPTS = 3
const PACKAGE_NAME = 'tw-fuse'
// Where the app root usually lives, for the one step init leaves to the user
const ROOT_FILES = [
  'src/main.tsx',
  'src/main.jsx',
  'src/index.tsx',
  'app/layout.tsx',
  'src/app/layout.tsx',
  'pages/_app.tsx',
]

// Rules a starter template leaves in the CSS entry that win over tw-fuse's; named, never deleted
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
type Choice = { library: string; primary: string; cssEntry: string }

// A type-only import: the config loads before tw-fuse is installed (npx, --no-install)
const template = (
  library: string,
  primary: string,
  next: boolean,
) => `import type { Config } from 'tw-fuse'

export default {
  library: '${library}',
  theme: {
    primary: '${primary}',
    colors: { success: 'green', warning: 'amber', info: 'sky' },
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

  const choices = names.map((name, index) => `${index + 1}) ${name}`).join('  ')
  const numbers = names.map((_, index) => index + 1).join(', ')
  for (let attempt = 0; attempt < ASK_ATTEMPTS; attempt++) {
    const answer = (await io.ask(`Which CSS file is your entry? ${choices}`)).trim()
    const picked = entries[Number(answer) - 1]
    if (picked) {
      return picked
    }

    io.log(`  '${answer}' is not one of ${numbers}`)
  }

  io.log('✖ no CSS entry picked: pass --css <path>')

  return null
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
  const isLibrary = (name: string | undefined): name is string =>
    name !== undefined && libraries.includes(name)
  let library = given
  if (library === undefined) {
    if (!io.isTTY) {
      io.log(`✖ no terminal to ask: pass --library ${libraries.join('|')}`)
      return null
    }

    for (let attempt = 0; attempt < ASK_ATTEMPTS && !isLibrary(library); attempt++) {
      library = (await io.ask(`Which library? (${libraries.join(' / ')})`)).trim()
      if (!isLibrary(library)) {
        io.log(`  '${library}' is not one of ${libraries.join(', ')}`)
      }
    }
  }

  if (isLibrary(library)) {
    return library
  }

  io.log(`✖ library must be one of ${libraries.join(', ')}`)

  return null
}

async function choosePrimary(io: Io, given: string | undefined): Promise<string> {
  if (given !== undefined) {
    return given
  }

  if (!io.isTTY) {
    return DEFAULT_PRIMARY
  }

  const answer = await io.ask(`Primary colour: a Tailwind palette (Enter = ${DEFAULT_PRIMARY})`)

  return answer.trim() || DEFAULT_PRIMARY
}

async function chooseTheme(ctx: Context, project: Project, flags: Flags) {
  const library = await chooseLibrary(ctx.io, flags.library, Object.keys(ctx.adapters))
  if (library === null) {
    return null
  }

  const palettes = parseTailwindTheme(project.tailwind!.themeCss).palettes
  const primary = await choosePrimary(ctx.io, flags.primary)
  if (!palettes[primary]) {
    const known = Object.keys(palettes).join(', ')
    ctx.io.log(`✖ '${primary}' is not a Tailwind palette (${known})`)
    return null
  }

  return { library, primary }
}

// The library's packages (with its Next.js companions in a Next.js app), and tw-fuse itself
// when init ran through npx
function installPackages(ctx: Context, project: Project, library: string, next: boolean) {
  const self: Record<string, string> =
    PACKAGE_NAME in project.dependencies ? {} : { [PACKAGE_NAME]: `^${VERSION}` }
  const adapter = ctx.adapters[library]
  const packages = { ...adapter.packages, ...(next ? adapter.nextPackages : {}), ...self }
  const commands = installCommands(detectPackageManager(project.files), packages, [])

  return runInstall(ctx.io, `Packages for ${library}:`, commands)
}

// Points the CSS entry at tw-fuse.css; with write false, only says what to change
function rewireCssEntry(dir: string, ctx: Context, cssEntry: string, write: boolean) {
  const importPath = cssImportPath(cssEntry, resolve(dir, DEFAULT_OUT_DIR))
  const result = rewriteCssEntry(ctx.fs.read(cssEntry) ?? '', importPath)
  const name = shown(dir, cssEntry)
  if ('manual' in result) {
    const reason = 'tw-fuse.css imports Tailwind without them'
    ctx.io.log(`! ${name}: ${result.manual} has options tw-fuse does not support yet (${reason});`)
    ctx.io.log('  left as it is, so tw-fuse.css is not imported')
  } else if (write) {
    ctx.io.log(`✔ ${name}: ${result.line} → @import "${importPath}";`)
    ctx.fs.write(cssEntry, result.text)
  } else {
    ctx.io.log(`  ${name}: replace ${result.line} with @import "${importPath}";`)
  }
}

function warnCssConflicts(dir: string, ctx: Context, cssEntry: string) {
  const text = ctx.fs.read(cssEntry) ?? ''
  for (const [rule, found, why] of CSS_CONFLICTS.filter(([, pattern]) => pattern.test(text))) {
    ctx.io.log(`! ${shown(dir, cssEntry)}: ${rule} ${why}: remove it`)
  }
}

function printProviderStep(dir: string, ctx: Context, next: boolean) {
  const outDir = resolve(dir, DEFAULT_OUT_DIR)
  const root = ROOT_FILES.find(file => ctx.fs.exists(join(dir, file)))
  const from = root
    ? relativeImport(join(dir, root), join(outDir, 'provider'))
    : `<path to>/${shown(dir, outDir)}/provider`
  ctx.io.log(`Last step: wrap your app root${root ? ` in ${root}` : ''} once`)
  if (!next) {
    ctx.io.log(`  import { FuseProvider } from '${from}'`)
    ctx.io.log('  <FuseProvider><App /></FuseProvider>')
    return
  }

  // the mode script sets the mode attributes on <html> before React hydrates
  ctx.io.log(`  import { FuseProvider, ModeScript } from '${from}'`)
  ctx.io.log('  <html suppressHydrationWarning>')
  ctx.io.log('    <head><ModeScript /></head>')
  ctx.io.log('    <body><FuseProvider>{children}</FuseProvider></body>')
}

// After the config is written nothing stops init: what is left is printed for the user
async function writeAndGenerate(dir: string, ctx: Context, project: Project, choice: Choice) {
  const next = 'next' in project.dependencies
  ctx.fs.write(join(dir, CONFIG_FILE), template(choice.library, choice.primary, next))
  ctx.io.log(`✔ ${CONFIG_FILE}  library: '${choice.library}' · primary: '${choice.primary}'`)
  const installed = await installPackages(ctx, project, choice.library, next)
  if (installed !== 0) {
    ctx.io.log(`! install failed: run it yourself (exit ${installed})`)
  }

  const generated = await generate(dir, ctx, { afterInit: true })
  if (generated !== 0) {
    ctx.io.log(`✖ fix the errors above in ${CONFIG_FILE}, then run npx tw-fuse generate`)
  }

  rewireCssEntry(dir, ctx, choice.cssEntry, generated === 0)
  warnCssConflicts(dir, ctx, choice.cssEntry)
  printProviderStep(dir, ctx, next)
  printRequestTimeStep(dir, ctx, ctx.adapters[choice.library])

  return generated === 0 ? installed : generated
}

export async function init(dir: string, ctx: Context, flags: Flags): Promise<number> {
  const project = checkProject(dir, ctx)
  const cssEntry = project && (await chooseCssEntry(dir, ctx, flags.css))
  const theme = project && cssEntry && (await chooseTheme(ctx, project, flags))
  if (!project || !cssEntry || !theme) {
    return 1
  }

  ctx.io.log(`✔ tailwindcss ${project.tailwind!.version} · react ${project.react!.version}`)

  return writeAndGenerate(dir, ctx, project, { ...theme, cssEntry })
}
