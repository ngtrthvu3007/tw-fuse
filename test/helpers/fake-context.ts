import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { basename, dirname, join, resolve } from 'node:path'
import { adapters } from '../../src/adapters/index.ts'
import type { Context, Fs, Io } from '../../src/cli/index.ts'

/** every library's packages, at the lowest version of the range tw-fuse supports */
export const ALL_LIBRARIES = Object.fromEntries(
  Object.values(adapters).flatMap(adapter =>
    Object.entries({ ...adapter.packages, ...adapter.nextPackages }).map(([name, range]) => [
      name,
      // '^9' → 9.0.0, '^9.1' → 9.1.0
      `${range.replace('^', '')}.0.0`.split('.').slice(0, 3).join('.'),
    ]),
  ),
)

const themeCss = readFileSync(new URL('../fixtures/tailwind-theme.css', import.meta.url), 'utf8')

export type FakeOptions = {
  /** project folder; `root` holds node_modules (a parent of `dir` for monorepos) */
  dir?: string
  root?: string
  tailwind?: string
  react?: string
  /** installed packages: name → version */
  packages?: Record<string, string>
  /** dependencies declared in the project's package.json */
  deps?: Record<string, string>
  /** tw-fuse.config.ts's default export; an Error makes the import throw; omitted: no file */
  config?: unknown
  files?: Record<string, string>
  answers?: string[]
  io?: Partial<Io>
}

// A config written by init: its types stripped, run as the module it is
async function importWrittenConfig(text: string): Promise<unknown> {
  const code = stripTypeScriptTypes(text)
  const module = await import(`data:text/javascript,${encodeURIComponent(code)}`)
  return module.default
}

// One file, one key: tests write '/app/src/index.css', and on Windows resolve() gives 'D:\\app\\src\\index.css'
const posix = (path: string) => path.replaceAll('\\', '/').replace(/^[a-z]:(?=\/)/i, '')
// what a real walk returns: the system's drive and separator
const native = (path: string) => resolve(path)

class PathMap<Value> extends Map<string, Value> {
  override get(path: string) {
    return super.get(posix(path))
  }

  override set(path: string, value: Value) {
    return super.set(posix(path), value)
  }

  override has(path: string) {
    return super.has(posix(path))
  }

  override delete(path: string) {
    return super.delete(posix(path))
  }
}

// the folders a file sits in, below the walked folder
function foldersBetween(top: string, file: string): string[] {
  const folders: string[] = []
  for (
    let folder = dirname(file);
    folder !== top && folder.length > top.length;
    folder = dirname(folder)
  ) {
    folders.push(folder)
  }

  return folders
}

export function fakeContext(opts: FakeOptions = {}) {
  const dir = opts.dir ?? '/app'
  const root = opts.root ?? dir
  const files = new PathMap<string>(Object.entries(opts.files ?? {}))
  const configs = new PathMap<unknown>()
  const watchers: { dir: string; onChange: (name: string) => void }[] = []
  const logs: string[] = []
  const runs: string[] = []
  const answers = [...(opts.answers ?? [])]

  const pkg = (name: string, version: string) =>
    files.set(join(root, 'node_modules', name, 'package.json'), JSON.stringify({ name, version }))
  pkg('tailwindcss', opts.tailwind ?? '4.3.5')
  files.set(join(root, 'node_modules', 'tailwindcss', 'theme.css'), themeCss)
  pkg('react', opts.react ?? '19.3.1')
  for (const [name, version] of Object.entries(opts.packages ?? {})) {
    pkg(name, version)
  }
  files.set(
    join(dir, 'package.json'),
    JSON.stringify({ type: 'module', devDependencies: opts.deps ?? { tailwindcss: '^4.3.5' } }),
  )

  const setConfig = (config: unknown) => {
    files.set(join(dir, 'tw-fuse.config.ts'), '// fake')
    configs.set(join(dir, 'tw-fuse.config.ts'), config)
  }
  if ('config' in opts) {
    setConfig(opts.config)
  }

  const fs: Fs = {
    read: path => files.get(path) ?? null,
    write: (path, text) => {
      files.set(path, text)
    },
    exists: path => files.has(path) || [...files.keys()].some(f => f.startsWith(`${posix(path)}/`)),
    mkdir: () => {},
    walk: (folder, skip) =>
      [...files.keys()]
        .filter(
          file =>
            file.startsWith(`${posix(folder)}/`) && !foldersBetween(posix(folder), file).some(skip),
        )
        .map(native),
    list: folder => [
      ...new Set([...files.keys()].filter(f => dirname(f) === posix(folder)).map(f => basename(f))),
    ],
    watch: (folder, onChange, signal) => {
      const w = { dir: folder, onChange }
      watchers.push(w)
      signal.addEventListener('abort', () => watchers.splice(watchers.indexOf(w), 1), {
        once: true,
      })
    },
  }
  const io: Io = {
    log: line => {
      logs.push(line)
    },
    ask: async () => answers.shift() ?? '',
    // an answer names the choice; none takes the highlighted one, as Enter does
    select: async (_question, choices, initial = 0) => answers.shift() ?? choices[initial],
    run: async command => {
      runs.push(command)
      return 0
    },
    isTTY: true,
    yes: false,
    install: false,
    ...opts.io,
  }
  const ctx: Context = {
    io,
    fs,
    adapters,
    importConfig: async path => {
      if (!configs.has(path) && files.has(path)) {
        return importWrittenConfig(files.get(path)!)
      }
      const config = configs.get(path)
      if (config instanceof Error) {
        throw config
      }
      return config
    },
  }
  return {
    ctx,
    dir,
    files,
    logs,
    runs,
    setConfig,
    text: () => logs.join('\n'),
    /** a file changed on disk: wakes the watchers of its folder */
    change: (path: string) => {
      for (const w of watchers.filter(w => w.dir === dirname(path))) {
        w.onChange(basename(path))
      }
    },
  }
}
