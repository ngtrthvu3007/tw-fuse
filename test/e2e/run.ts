// npm run e2e -- <lib> [--next] [playwright args]: generates and type-checks the fixture, writes
// the expected values, then runs Playwright on the Vite dev server, or (--next) on a Next.js build
import { spawnSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { adapters, type LibraryName } from '../../src/adapters/index.ts'
import { loadConfig, nodeContext, readProject } from '../../src/cli/index.ts'
import { hookTokens, parseTailwindTheme, readTokens } from '../../src/core/index.ts'

const args = process.argv.slice(2)
const next = args.includes('--next')
const [lib = 'antd', ...rest] = args.filter(a => a !== '--next')
process.env.LIB = lib
const e2e = new URL('./', import.meta.url)
const fixture = fileURLToPath(new URL(next ? 'fixtures/next/' : 'fixtures/vite/', e2e))
const run = (cmd: string, args: string[], cwd?: string) =>
  spawnSync(cmd, args, { cwd, stdio: 'inherit', env: process.env }).status ?? 1
// node + the tool's script: spawnSync cannot run npx (npx.cmd) on Windows without a shell
const tool = (script: string, args: string[]) =>
  run(process.execPath, [fileURLToPath(new URL(`../../node_modules/${script}`, e2e)), ...args])

const generated = run(
  process.execPath,
  [fileURLToPath(new URL('../../src/cli/main.ts', e2e)), 'generate', '--no-install'],
  fixture,
)
if (generated !== 0) {
  process.exit(generated)
}

// The project's own tsc over the generated files and the fixture; with --next, the build does it
const prepared = next
  ? tool('next/dist/bin/next', ['build', fixture])
  : tool('typescript/bin/tsc', ['--noEmit', '-p', fixture])
if (prepared !== 0) {
  process.exit(prepared)
}

const ctx = nodeContext({ cwd: fixture, yes: false, install: false })
const { config } = await loadConfig(fixture, ctx)
const { tokens } = readTokens({
  theme: config!.theme ?? {},
  tailwind: parseTailwindTheme(readProject(ctx.fs, fixture).tailwind!.themeCss),
})
writeFileSync(
  new URL('.expected.json', e2e),
  JSON.stringify(
    {
      lib,
      light: hookTokens(tokens!, 'light'),
      dark: hookTokens(tokens!, 'dark'),
      // the library's own: Tailwind's default transition, and breakpoints: 'library'
      motion: adapters[lib as LibraryName].motion,
      breakpoints: adapters[lib as LibraryName].breakpoints,
    },
    null,
    2,
  ),
)

const playwrightConfig = next ? 'playwright.next.config.ts' : 'playwright.config.ts'
process.exit(
  tool('@playwright/test/cli.js', [
    'test',
    '-c',
    fileURLToPath(new URL(playwrightConfig, e2e)),
    ...rest,
  ]),
)
