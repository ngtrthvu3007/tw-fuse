import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { mantineAdapter } from '../../../../src/adapters/mantine/index.ts'
import { parseTailwindTheme, readTokens } from '../../../../src/core/index.ts'
import { STEPS } from '../../../../src/types.ts'

const tailwind = parseTailwindTheme(
  readFileSync(new URL('../../../fixtures/tailwind-theme.css', import.meta.url), 'utf8'),
)
const onlyDark = Object.fromEntries(STEPS.map(s => [s, s === '950' ? '#1e3a8a' : '#fef9c3']))

test('mantine rejects a primary DEFAULT above 900', () => {
  const { tokens } = readTokens({ theme: { primary: onlyDark }, tailwind })
  const issues = mantineAdapter.validate!(tokens!)
  assert.equal(issues[0].path, 'theme.primary')
  assert.match(issues[0].message, /Mantine's palette stops at 900/)
})

test('mantine accepts the default theme', () => {
  const { tokens } = readTokens({ theme: {}, tailwind })
  assert.deepEqual(mantineAdapter.validate!(tokens!), [])
})
