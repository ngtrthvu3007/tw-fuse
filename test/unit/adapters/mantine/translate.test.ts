import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseTailwindTheme } from '../../../../src/core/palettes.ts'
import { readTokens } from '../../../../src/core/tokens.ts'
import { translateMantine } from '../../../../src/adapters/mantine/translate.ts'

const tailwind = parseTailwindTheme(
  readFileSync(new URL('../../../fixtures/tailwind-theme.css', import.meta.url), 'utf8'),
)
const { tokens } = readTokens({ theme: { colors: { success: 'emerald' } }, tailwind })

test('default theme: 10-shade tuples, primary shade per mode, z from the token scale', () => {
  assert.ok(tokens)
  const m = translateMantine(tokens)
  assert.equal(m.primaryColor, 'primary')
  assert.deepEqual(m.primaryShade, { light: 6, dark: 4 }) // blue-600 / blue-400
  assert.equal(m.colors.primary.length, 10)
  assert.equal(m.colors.primary[9], tailwind.palettes.blue['900'])
  assert.equal(m.colors.success[0], tailwind.palettes.emerald['50'])
  assert.deepEqual(m.zIndex, { modal: 1400, popover: 1500, tooltip: 1800 })
  assert.deepEqual(m.radius, { sm: '0.25rem', md: '0.375rem', lg: '0.5rem' })
  assert.equal(m.defaultRadius, 'md')
})

test("Mantine's dark palette follows the theme gray: dark-6 is the surface, dark-7 the background", () => {
  assert.ok(tokens)
  const dark = translateMantine(tokens).colors.dark
  assert.equal(dark.length, 10)
  assert.equal(dark[0], tailwind.palettes.gray['300'])
  assert.equal(dark[6], tokens.color.dark.neutral.surface)
  assert.equal(dark[7], tokens.color.dark.neutral.background)
})
