// No release-age flag: the project's own .npmrc applies when the command runs

export type PackageManager = 'npm' | 'pnpm' | 'yarn' | 'bun'

const LOCKFILES: [string, PackageManager][] = [
  ['pnpm-lock.yaml', 'pnpm'],
  ['yarn.lock', 'yarn'],
  ['bun.lock', 'bun'],
  ['bun.lockb', 'bun'],
  ['package-lock.json', 'npm'],
]

const VERBS: Record<PackageManager, { add: string; remove: string }> = {
  npm: { add: 'install', remove: 'uninstall' },
  pnpm: { add: 'add', remove: 'remove' },
  yarn: { add: 'add', remove: 'remove' },
  bun: { add: 'add', remove: 'remove' },
}

export function detectPackageManager(files: string[]): PackageManager {
  return LOCKFILES.find(([lock]) => files.includes(lock))?.[1] ?? 'npm'
}

// removals first, so the old library is gone before the new one is added
export function installCommands(
  pm: PackageManager,
  add: Record<string, string>,
  remove: string[],
): string[] {
  const lines: string[] = []
  if (remove.length) {
    lines.push(`${pm} ${VERBS[pm].remove} ${remove.join(' ')}`)
  }

  const pinned = Object.entries(add).map(([name, range]) => `${name}@${range}`)
  if (pinned.length) {
    lines.push(`${pm} ${VERBS[pm].add} ${pinned.join(' ')}`)
  }

  return lines
}
