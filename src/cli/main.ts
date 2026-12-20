#!/usr/bin/env node
import { realpathSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { generate, VERSION, watch } from './generate.ts'
import { init } from './init.ts'
import { nodeContext, type Context } from './context.ts'

const help = (ctx: Context) => `tw-fuse ${VERSION}

  tw-fuse init [--library <${Object.keys(ctx.adapters).join('|')}>] [--primary <palette|#hex>] [--css <file>] [--yes] [--no-install]
      writes tw-fuse.config.ts, installs the library, adds the provider to the app root
  tw-fuse generate [--watch] [--check] [--yes] [--no-install]
      writes tw-fuse/tw-fuse.css, theme.ts and provider.tsx (outDir in the config moves them)
      --check writes nothing: exit 1 when the files differ from what the config gives (CI, prebuild)

  --yes          install, and edit the app root and CSS entry, without asking
  --no-install   only print install commands`

export const OPTIONS = {
  library: { type: 'string' },
  primary: { type: 'string' },
  css: { type: 'string' },
  watch: { type: 'boolean' },
  check: { type: 'boolean' },
  yes: { type: 'boolean' },
  'no-install': { type: 'boolean' },
  help: { type: 'boolean', short: 'h' },
} as const

type Parsed = ReturnType<typeof parseArgs<{ options: typeof OPTIONS; allowPositionals: true }>>

async function generateOrWatch(
  cwd: string,
  context: Context,
  values: Parsed['values'],
): Promise<number> {
  if (values.check && values.watch) {
    context.io.log('✖ --check writes nothing and --watch writes on every save: use one of them')
    return 1
  }

  if (!values.watch) {
    return generate(cwd, context, { check: values.check })
  }

  const stop = new AbortController()
  process.once('SIGINT', () => stop.abort())
  await watch(cwd, context, stop.signal)

  return 0
}

export async function main(argv: string[], ctx?: Context): Promise<number> {
  let parsed: Parsed
  try {
    parsed = parseArgs({ args: argv, allowPositionals: true, options: OPTIONS })
  } catch (error) {
    const context = ctx ?? nodeContext({ cwd: process.cwd(), yes: false, install: false })
    context.io.log(`✖ ${(error as Error).message}\n\n${help(context)}`)

    return 1
  }

  const { values, positionals } = parsed
  const cwd = process.cwd()
  const context =
    ctx ?? nodeContext({ cwd, yes: Boolean(values.yes), install: !values['no-install'] })
  const [command] = positionals
  if (values.help || !command) {
    context.io.log(help(context))
    return values.help ? 0 : 1
  }

  switch (command) {
    case 'init':
      return init(cwd, context, {
        library: values.library,
        primary: values.primary,
        css: values.css,
      })
    case 'generate':
      return generateOrWatch(cwd, context, values)
    default:
      context.io.log(`✖ unknown command '${command}'\n\n${help(context)}`)

      return 1
  }
}

// Run when executed as the bin (through its symlink too), not when imported by tests
/* node:coverage ignore next 3 */
if (process.argv[1] && pathToFileURL(realpathSync(process.argv[1])).href === import.meta.url) {
  process.exitCode = await main(process.argv.slice(2))
}
