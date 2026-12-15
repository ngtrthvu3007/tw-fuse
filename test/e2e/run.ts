// npm run e2e -- <lib> [--next] [playwright args]: generates the fixture for one library, type-checks it (Vite), writes
// the expected token values for the specs, then runs Playwright: against the Vite dev server, or with --next against a
// production build of the Next.js fixture (server rendering).
import { spawnSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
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

const generated = run(
  process.execPath,
  [fileURLToPath(new URL('../../src/cli/main.ts', e2e)), 'generate', '--no-install'],
  fixture,
)
if (generated !== 0) {
  process.exit(generated)
}

// The project's own tsc over the generated files and the fixture (Register augmentation, provider props);
// with --next, the production build stands in for it
const prepared = next
  ? run('npx', ['next', 'build', fixture])
  : run('npx', ['tsc', '--noEmit', '-p', fixture])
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
    { lib, light: hookTokens(tokens!, 'light'), dark: hookTokens(tokens!, 'dark') },
    null,
    2,
  ),
)

const playwrightConfig = next ? 'playwright.next.config.ts' : 'playwright.config.ts'
process.exit(
  run('npx', ['playwright', 'test', '-c', fileURLToPath(new URL(playwrightConfig, e2e)), ...rest]),
)
