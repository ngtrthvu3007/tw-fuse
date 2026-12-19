import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseTailwindTheme } from '../../../../src/core/palettes.ts'
import { readTokens } from '../../../../src/core/tokens.ts'
import { translateMantine } from '../../../../src/adapters/mantine/translate.ts'
import { STEPS } from '../../../../src/types.ts'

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
  assert.equal(m.checkboxRadius, '0.25rem')
})

test("Mantine's dark palette follows the theme gray: dark-6 is the surface, dark-7 the background", () => {
  assert.ok(tokens)
  const dark = translateMantine(tokens).colors.dark
  assert.equal(dark.length, 10)
  assert.equal(dark[0], tailwind.palettes.stone['300'])
  assert.equal(dark[6], tokens.color.dark.neutral.surface)
  assert.equal(dark[7], tokens.color.dark.neutral.background)
})

test("Mantine's gray follows the theme gray, and the steps it writes muted text with are readable", () => {
  assert.ok(tokens)
  const { gray, dark } = translateMantine(tokens).colors
  const { light: lightMode, dark: darkMode } = tokens.color
  assert.equal(gray.length, 10)
  assert.equal(gray[1], tailwind.palettes.stone['100'])
  assert.equal(gray[6], lightMode.neutral.mutedForeground) // a Notification's text in light mode
  assert.equal(dark[2], darkMode.neutral.mutedForeground) // and in dark mode
})

test('a large radius does not round a checkbox into a circle', () => {
  const { tokens: round } = readTokens({ theme: { radius: 16 }, tailwind })
  assert.equal(translateMantine(round!).radius.sm, '0.75rem')
  assert.equal(translateMantine(round!).checkboxRadius, '0.25rem')
})

test('a fill at 950 takes the last of the ten shades', () => {
  const pale = Object.fromEntries(STEPS.map(step => [step, step === '950' ? '#1e3a8a' : '#fef9c3']))
  const { tokens: dark } = readTokens({ theme: { primary: pale }, tailwind })
  assert.equal(dark!.step.light.primary, '950')
  assert.equal(translateMantine(dark!).primaryShade.light, 9)
})

test('reduced motion is respected; theme.motion reaches Collapse only, under the user theme', () => {
  assert.deepEqual(translateMantine(tokens!).defaults, { respectReducedMotion: true })
  const moving = readTokens({ theme: { motion: { duration: 300, easing: 'linear' } }, tailwind })
  assert.deepEqual(translateMantine(moving.tokens!).defaults.components, {
    Collapse: { defaultProps: { transitionDuration: 300, transitionTimingFunction: 'linear' } },
  })
})
