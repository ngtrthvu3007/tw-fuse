import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, watch, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { clearScreenDown, emitKeypressEvents, moveCursor } from 'node:readline'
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

type KeyInput = NodeJS.ReadableStream & { setRawMode(mode: boolean): unknown }
type Key = { name?: string; ctrl?: boolean }

const VISIBLE_CHOICES = 10
const HIDE_CURSOR = '\x1b[?25l'
const SHOW_CURSOR = '\x1b[?25h'
const MOVES: Record<string, number> = { up: -1, down: 1 }
const ENTER = ['return', 'enter']

export function selectLines(question: string, choices: string[], index: number): string[] {
  const centred = index - Math.floor(VISIBLE_CHOICES / 2)
  const start = Math.max(0, Math.min(centred, choices.length - VISIBLE_CHOICES))
  const shown = choices.slice(start, start + VISIBLE_CHOICES).map((choice, at) => {
    return `${start + at === index ? '❯' : ' '} ${choice}`
  })

  return [`? ${question} (↑ ↓, Enter)`, ...shown]
}

// Raw mode for the arrow keys; Ctrl+C and Escape cancel, and the terminal is put back either way
export function select(
  input: KeyInput,
  output: NodeJS.WritableStream,
  { question, choices, initial = 0 }: { question: string; choices: string[]; initial?: number },
): Promise<string | null> {
  let index = initial
  let drawn = 0
  const draw = (lines: string[]) => {
    moveCursor(output, 0, -drawn)
    clearScreenDown(output)
    output.write(`${lines.join('\n')}\n`)
    drawn = lines.length
  }

  emitKeypressEvents(input)
  input.setRawMode(true)
  input.resume()
  output.write(HIDE_CURSOR)
  draw(selectLines(question, choices, index))

  return new Promise(done => {
    const finish = (picked: string | null) => {
      input.off('keypress', onKey)
      input.setRawMode(false)
      input.pause()
      draw([`? ${question} ${picked ?? '(cancelled)'}`])
      output.write(SHOW_CURSOR)
      done(picked)
    }
    const onKey = (_text: string | undefined, key: Key = {}) => {
      if ((key.ctrl && key.name === 'c') || key.name === 'escape') {
        return finish(null)
      }

      if (ENTER.includes(key.name ?? '')) {
        return finish(choices[index])
      }

      index = (index + (MOVES[key.name ?? ''] ?? 0) + choices.length) % choices.length
      draw(selectLines(question, choices, index))
    }
    input.on('keypress', onKey)
  })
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
    select: (question, choices, initial) =>
      select(process.stdin, process.stdout, { question, choices, initial }),
    // our own command lines, through the shell so npm.cmd works on Windows
    run: command =>
      new Promise(done => {
        spawn(command, { cwd, shell: true, stdio: 'inherit' }).on('close', code => done(code ?? 1))
      }),
    isTTY: Boolean(process.stdin.isTTY && process.stdout.isTTY),
    color: Boolean(process.stdout.isTTY) && !process.env.NO_COLOR,
    yes,
    install,
  }
}
/* node:coverage enable */

const TYPELESS_PACKAGE = 'MODULE_TYPELESS_PACKAGE_JSON'

// Node's warning on a package without "type": noise in a new Next.js app, and its fix can break it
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
