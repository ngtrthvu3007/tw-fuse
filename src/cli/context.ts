import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, watch, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { pathToFileURL } from 'node:url'
import { adapters } from '../adapters/index.ts'
import type { Adapter } from '../adapters/index.ts'
import type { Io } from './io.ts'

export type { Io } from './io.ts'

export type Fs = {
  read(path: string): string | null
  write(path: string, text: string): void
  exists(path: string): boolean
  mkdir(path: string): void
  list(dir: string): string[]
  // every file under dir, not entering the folders skip() names
  walk(dir: string, skip: (path: string) => boolean): string[]
  watch(dir: string, onChange: (name: string) => void, signal: AbortSignal): void
}

export type Context = {
  io: Io
  fs: Fs
  importConfig(path: string): Promise<unknown>
  adapters: Record<string, Adapter>
}

/* node:coverage disable */
const nodeFs: Fs = {
  read: path => (existsSync(path) ? readFileSync(path, 'utf8') : null),
  write: (path, text) => writeFileSync(path, text),
  exists: existsSync,
  mkdir: path => {
    mkdirSync(path, { recursive: true })
  },
  list: readdirSync,
  walk: (dir, skip) => {
    const found: string[] = []
    const visit = (folder: string) => {
      for (const entry of readdirSync(folder, { withFileTypes: true })) {
        const path = join(folder, entry.name)
        if (!entry.isDirectory()) {
          found.push(path)
        } else if (!skip(path)) {
          visit(path)
        }
      }
    }
    visit(dir)

    return found
  },
  watch: (dir, onChange, signal) => {
    watch(dir, { signal }, (_event, name) => {
      if (name) {
        onChange(String(name))
      }
    })
  },
}

function nodeIo(cwd: string, yes: boolean, install: boolean): Io {
  return {
    log: line => console.log(line),
    ask: async question => {
      const rl = createInterface({ input: process.stdin, output: process.stdout })
      try {
        return await rl.question(`? ${question} `)
      } finally {
        rl.close()
      }
    },
    // our own command lines (package names from the adapters), run through the shell so npm.cmd
    // works on Windows
    run: command =>
      new Promise(done => {
        spawn(command, { cwd, shell: true, stdio: 'inherit' }).on('close', code => done(code ?? 1))
      }),
    isTTY: Boolean(process.stdin.isTTY && process.stdout.isTTY),
    yes,
    install,
  }
}
/* node:coverage enable */

const TYPELESS_PACKAGE = 'MODULE_TYPELESS_PACKAGE_JSON'

// Node warns that a package without "type" is slower to load, and advises adding "module": noise on
// every run in a new Next.js app, and a change that could break the app's other config files
async function withoutTypelessWarning<Result>(load: () => Promise<Result>): Promise<Result> {
  const { emitWarning } = process
  process.emitWarning = ((...args: unknown[]) => {
    const isTypeless = args.some(
      arg => (arg as { code?: string } | undefined)?.code === TYPELESS_PACKAGE,
    )
    return isTypeless ? undefined : Reflect.apply(emitWarning, process, args)
  }) as typeof emitWarning
  try {
    return await load()
  } finally {
    process.emitWarning = emitWarning
  }
}

export function nodeContext(opts: { cwd: string; yes: boolean; install: boolean }): Context {
  return {
    io: nodeIo(opts.cwd, opts.yes, opts.install),
    fs: nodeFs,
    // the query defeats the module cache, so --watch sees every edit
    importConfig: path =>
      withoutTypelessWarning(
        async () => (await import(`${pathToFileURL(path).href}?t=${Date.now()}`)).default,
      ),
    adapters,
  }
}
