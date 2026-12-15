// Walks up node_modules folders (hoisted monorepos, pnpm links); versions come from the installed
// package, not a range
import { dirname, join } from 'node:path'
import type { Fs } from './context.ts'

const LOCKFILES = ['pnpm-lock.yaml', 'yarn.lock', 'bun.lock', 'bun.lockb', 'package-lock.json']
const REQUIRED_MAJOR = { tailwindcss: 4, react: 19 } as const
const TAILWIND_THEME_FILE = 'theme.css'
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
/** The adapters' ranges are all '^<major>'. */
export const inRange = (version: string, range: string) =>
  major(version) === Number(range.replace('^', ''))

const installedNote = (found?: { version: string }) =>
  found ? ` (installed: ${found.version})` : ''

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
