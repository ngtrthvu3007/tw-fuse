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

// The plain `@import "tailwindcss";` line becomes the tw-fuse import; an import with options
// (prefix, source…) is the user's to change, since tw-fuse.css imports Tailwind without them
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

// How a file imports another: posix separators, and ./ for a sibling folder
export function relativeImport(fromFile: string, target: string): string {
  const path = relative(dirname(fromFile), target).split(sep).join('/')
  return path.startsWith('.') ? path : `./${path}`
}

export const cssImportPath = (cssEntry: string, outDir: string) =>
  relativeImport(cssEntry, join(outDir, OUTPUT_FILES.css))
