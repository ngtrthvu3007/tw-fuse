// Walks up node_modules (hoisted monorepos, pnpm links); versions are the installed ones
import { dirname, join, relative, sep } from 'node:path'
import type { Context, Fs } from './context.ts'
import type { Adapter } from '../adapters/index.ts'

const LOCKFILES = ['pnpm-lock.yaml', 'yarn.lock', 'bun.lock', 'bun.lockb', 'package-lock.json']
const REQUIRED_MAJOR = { tailwindcss: 4, react: 19 } as const
const TAILWIND_THEME_FILE = 'theme.css'
const NEXT_CONFIGS = ['next.config.ts', 'next.config.mts', 'next.config.mjs', 'next.config.js']
// not commented out, not false; a variable counts as on
const CACHE_COMPONENTS = /^[^/\n]*\bcacheComponents\s*:(?!\s*false\b)/m
export const TAILWIND_GUIDE = 'https://tailwindcss.com/docs/installation'

function* upwards(dir: string) {
  for (let folder = dir; ; folder = dirname(folder)) {
    yield folder
    if (dirname(folder) === folder) {
      return
    }
  }
}

export function findInstalled(
  fs: Fs,
  dir: string,
  pkg: string,
): { version: string; dir: string } | undefined {
  for (const folder of upwards(dir)) {
    const file = join(folder, 'node_modules', pkg, 'package.json')
    const text = fs.read(file)
    if (text !== null) {
      return { version: String(JSON.parse(text).version), dir: dirname(file) }
    }
  }

  return undefined
}

export type Project = {
  files: string[]
  tailwind?: { version: string; themeCss: string }
  react?: { version: string }
  dependencies: Record<string, string>
}

export function readProject(fs: Fs, dir: string): Project {
  const hasLockfile = (folder: string) => LOCKFILES.some(name => fs.exists(join(folder, name)))
  const lockDir = [...upwards(dir)].find(hasLockfile) ?? dir
  const tailwind = findInstalled(fs, dir, 'tailwindcss')
  const themeCss = tailwind && fs.read(join(tailwind.dir, TAILWIND_THEME_FILE))
  const react = findInstalled(fs, dir, 'react')
  const pkg = JSON.parse(fs.read(join(dir, 'package.json')) ?? '{}')

  return {
    files: fs.list(lockDir),
    tailwind: tailwind && themeCss ? { version: tailwind.version, themeCss } : undefined,
    react: react && { version: react.version },
    dependencies: { ...pkg.dependencies, ...pkg.devDependencies },
  }
}

const major = (version: string) => Number(version.split('.')[0])
/** The adapters' ranges are '^<major>' or '^<major>.<minor>'. */
export function inRange(version: string, range: string) {
  const [wantMajor, wantMinor = 0] = range.replace('^', '').split('.').map(Number)
  const [hasMajor, hasMinor] = version.split('.').map(Number)
  return hasMajor === wantMajor && hasMinor >= wantMinor
}

const installedNote = (found?: { version: string }) =>
  found ? ` (installed: ${found.version})` : ''

/** A path as the user reads it, from the project folder: forward slashes on every system. */
export const shown = (dir: string, path: string) => relative(dir, path).split(sep).join('/')

export function prerequisites(project: Project): string[] {
  const problems: string[] = []
  const { tailwind, react } = project
  if (!tailwind || major(tailwind.version) !== REQUIRED_MAJOR.tailwindcss) {
    problems.push(
      `tailwindcss ^${REQUIRED_MAJOR.tailwindcss} not found${installedNote(tailwind)}. ` +
        `Set up Tailwind v4 for your bundler first: ${TAILWIND_GUIDE}`,
    )
  }

  if (!react || major(react.version) !== REQUIRED_MAJOR.react) {
    problems.push(`react ^${REQUIRED_MAJOR.react} not found${installedNote(react)}`)
  }

  return problems
}

/** create-next-app turns cacheComponents on, and `next build` then fails for such a library. */
export const rendersAtRequest = (dir: string, ctx: Context, adapter: Adapter): boolean =>
  Boolean(adapter.rendersAtRequest) &&
  NEXT_CONFIGS.some(name => CACHE_COMPONENTS.test(ctx.fs.read(join(dir, name)) ?? ''))

export function requestTimeStep(dir: string, ctx: Context, adapter: Adapter): string[] {
  if (!rendersAtRequest(dir, ctx, adapter)) {
    return []
  }

  const lines = [
    'In app/layout.tsx, render the provider at request time: with cacheComponents in next.config,',
    `next build refuses ${adapter.name} (it reads Math.random() and the clock while rendering)`,
    "  import { Suspense } from 'react'",
    "  import { connection } from 'next/server'",
    '  async function AtRequest({ children }) { await connection(); return children }',
    '  <Suspense><AtRequest><FuseProvider>{children}</FuseProvider></AtRequest></Suspense>',
  ]

  return [lines.join('\n')]
}
