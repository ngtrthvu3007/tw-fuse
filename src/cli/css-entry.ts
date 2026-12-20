// The project's CSS entry is the file that imports Tailwind; init points it at tw-fuse.css
import { basename, dirname, join, relative, sep } from 'node:path'
import type { Fs } from './context.ts'
import { OUTPUT_FILES } from './emit.ts'

const SKIPPED_FOLDERS = new Set(['node_modules', 'dist', 'build', 'out', 'coverage'])
const ANY_TAILWIND_IMPORT = /^[ \t]*@import\s+(["'])tailwindcss\1[^\n]*$/m
const PLAIN_TAILWIND_IMPORT = /^[ \t]*@import\s+(["'])tailwindcss\1[ \t]*;?[ \t]*$/m

export function findCssEntries(fs: Fs, dir: string, outDir: string): string[] {
  const skip = (path: string) => {
    const name = basename(path)
    return name.startsWith('.') || SKIPPED_FOLDERS.has(name) || path === outDir
  }

  return fs
    .walk(dir, skip)
    .filter(path => path.endsWith('.css') && ANY_TAILWIND_IMPORT.test(fs.read(path) ?? ''))
    .sort()
}

// An import with options (prefix…) is left to the user: tw-fuse.css imports Tailwind without them
export function rewriteCssEntry(
  text: string,
  importPath: string,
): { text: string; line: string } | { manual: string } {
  const plain = PLAIN_TAILWIND_IMPORT.exec(text)
  if (plain) {
    return { text: text.replace(plain[0], `@import "${importPath}";`), line: plain[0].trim() }
  }

  return { manual: ANY_TAILWIND_IMPORT.exec(text)?.[0].trim() ?? '' }
}

const DECLARATIONS = (names: string) => `(?:\\s*(?:${names})\\s*:[^;{}]*;)+\\s*`
const TEMPLATE_VARS = DECLARATIONS('--background|--foreground')
// create-next-app's rules that win over tw-fuse; any other shape stays, and is only warned about
const TEMPLATE_RULES: [what: string, rule: RegExp][] = [
  [':root colours', new RegExp(`^:root\\s*\\{${TEMPLATE_VARS}\\}[ \\t]*\\n?`, 'm')],
  [
    'dark mode @media',
    new RegExp(
      `^@media\\s*\\(\\s*prefers-color-scheme\\s*:\\s*dark\\s*\\)\\s*\\{\\s*:root\\s*\\{${TEMPLATE_VARS}\\}\\s*\\}[ \\t]*\\n?`,
      'm',
    ),
  ],
  [
    'body colours and font',
    new RegExp(`^body\\s*\\{${DECLARATIONS('background|color|font-family')}\\}[ \\t]*\\n?`, 'm'),
  ],
  // the font moved to the config's theme.font (templateFont)
  [
    '@theme colours and font',
    /^[ \t]*--(?:color-background|color-foreground|font-sans)\s*:[^;{}]*;[ \t]*\n/gm,
  ],
]
const EMPTY_THEME = /^@theme[^{]*\{\s*\}[ \t]*\n?/m
const THEME_FONT = /@theme[^{]*\{[^}]*?--font-sans\s*:\s*([^;{}]+?)\s*;/
const BLANK_LINES = /\n{3,}/g

/** The --font-sans a template's @theme sets (create-next-app: Geist), for the config. */
export const templateFont = (css: string): string | undefined => THEME_FONT.exec(css)?.[1]

export function removeTemplateCss(css: string): { text: string; removed: string[] } {
  const removed = TEMPLATE_RULES.filter(([, rule]) => new RegExp(rule).test(css))
  const text = removed
    .reduce((left, [, rule]) => left.replace(rule, ''), css)
    .replace(EMPTY_THEME, '')
    .replace(BLANK_LINES, '\n\n')

  return { text: `${text.trimEnd()}\n`, removed: removed.map(([what]) => what) }
}

// How a file imports another: posix separators, and ./ for a sibling folder
export function relativeImport(fromFile: string, target: string): string {
  const path = relative(dirname(fromFile), target).split(sep).join('/')
  return path.startsWith('.') ? path : `./${path}`
}

export const cssImportPath = (cssEntry: string, outDir: string) =>
  relativeImport(cssEntry, join(outDir, OUTPUT_FILES.css))
