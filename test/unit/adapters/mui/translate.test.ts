import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseTailwindTheme } from '../../../../src/core/palettes.ts'
import { readTokens } from '../../../../src/core/tokens.ts'
import { translateMui } from '../../../../src/adapters/mui/translate.ts'
import type { ThemeInput } from '../../../../src/types.ts'

const tailwind = parseTailwindTheme(
  readFileSync(new URL('../../../fixtures/tailwind-theme.css', import.meta.url), 'utf8'),
)
const muiOf = (theme: ThemeInput) => {
  const { tokens } = readTokens({ theme, tailwind })
  assert.ok(tokens)
  return translateMui(tokens)
}

test('default theme: palettes per mode; primary.dark is the hover colour', () => {
  const t = muiOf({})
  assert.deepEqual(t.light.primary, { main: '#155dfc', dark: '#1447e6', contrastText: '#ffffff' })
  assert.deepEqual(t.dark.primary, { main: '#51a2ff', dark: '#8ec5ff', contrastText: '#162456' })
  assert.equal(t.light.error.main, '#c10007')
  assert.equal(t.light.divider, '#e5e7eb')
  assert.deepEqual(t.light.background, { default: '#f9fafb', paper: '#ffffff' })
  assert.deepEqual(t.light.text, { primary: '#101828', secondary: '#4a5565', disabled: '#99a1af' })
  assert.deepEqual(t.light.action, { disabledBackground: '#f3f4f6', disabled: '#99a1af' })
  assert.equal(t.borderRadius, 6)
  assert.equal(t.spacing, 4)
  assert.deepEqual(t.zIndex, { modal: 1400, snackbar: 1700, tooltip: 1800 })
})

test('success / warning / info fill MUI palette slots', () => {
  assert.equal(
    muiOf({ colors: { success: 'emerald' } }).light.success?.main,
    tailwind.palettes.emerald['700'],
  )
})
