// Runs the TypeScript compiler on a generated theme.ts, the way the user's project will (needs antd installed).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { adapters } from '../../../src/adapters/index.ts'
import { parseTailwindTheme } from '../../../src/core/palettes.ts'
import { readTokens } from '../../../src/core/tokens.ts'
import { emitThemeTs } from '../../../src/cli/emit.ts'

const root = new URL('../../../', import.meta.url)
const fixture = new URL('test/fixtures/generated-antd/', root)
const tsc = fileURLToPath(new URL('node_modules/typescript/bin/tsc', root))
const tailwind = parseTailwindTheme(
  readFileSync(new URL('test/fixtures/tailwind-theme.css', root), 'utf8'),
)
const { tokens } = readTokens({ theme: { colors: { success: 'emerald' } }, tailwind })

function check(extensions: unknown, project = 'tsconfig.json') {
  assert.ok(tokens)
  writeFileSync(
    new URL('theme.ts', fixture),
    emitThemeTs(
      adapters.antd!,
      tokens,
      extensions,
      '0.1.0',
      '@layer theme, base, antd, components, utilities;',
    ),
  )
  return spawnSync(
    process.execPath,
    [tsc, '--noEmit', '-p', fileURLToPath(new URL(project, fixture))],
    {
      encoding: 'utf8',
    },
  )
}

test('a generated theme.ts type-checks against antd', () => {
  const r = check({ components: { Button: { controlHeight: 36 } } })
  assert.equal(r.status, 0, r.stdout + r.stderr)
})

test('a wrong key in extensions is a type error in the project', () => {
  const r = check({ components: { Button: { controlHeigth: 36 } } })
  assert.notEqual(r.status, 0)
  assert.match(r.stdout, /controlHeigth/)
})

// Right after generate no file imports tw-fuse/react yet; the augmentation must still type-check
test('a generated theme.ts type-checks on its own, before the app imports the hooks', () => {
  const r = check({}, 'tsconfig.alone.json')
  assert.equal(r.status, 0, r.stdout + r.stderr)
})
