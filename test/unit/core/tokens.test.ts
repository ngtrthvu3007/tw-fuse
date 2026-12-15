import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseTailwindTheme } from '../../../src/core/palettes.ts'
import { hookTokens, radiusFrom, readTokens } from '../../../src/core/tokens.ts'
import { STEPS, type ThemeInput } from '../../../src/types.ts'

const tailwind = parseTailwindTheme(
  readFileSync(new URL('../../fixtures/tailwind-theme.css', import.meta.url), 'utf8'),
)
const read = (theme: ThemeInput) => readTokens({ theme, tailwind })
const paths = (theme: ThemeInput) => read(theme).issues.map(i => i.path)
const message = (theme: ThemeInput, path: string) =>
  read(theme).issues.find(i => i.path === path)?.message ?? ''

test('defaults: blue / red / gray, Chakra z scale, Tailwind radius and font', () => {
  const { tokens, issues } = read({})
  assert.deepEqual(issues, [])
  assert.ok(tokens)
  assert.equal(tokens.color.light.sets.primary.DEFAULT, '#155dfc')
  assert.equal(tokens.color.light.neutral.ring, '#155dfc')
  assert.equal(tokens.color.dark.neutral.ring, '#51a2ff')
  assert.equal(tokens.color.dark.sets.danger.DEFAULT, '#ff6467')
  assert.equal(tokens.palette.primary, 'blue')
  assert.equal(tokens.palette.gray, 'gray')
  assert.equal(tokens.step.light.primary, '600')
  assert.equal(tokens.step.dark.primary, '400')
  assert.deepEqual(tokens.z, {
    sticky: 1100,
    modal: 1400,
    popover: 1500,
    toast: 1700,
    tooltip: 1800,
  })
  assert.deepEqual(tokens.radius, { sm: 4, md: 6, lg: 8 })
  assert.deepEqual(tokens.focus, { width: 2, offset: 2 })
  assert.equal(tokens.spacing, 4)
  assert.equal(tokens.font.sans, tailwind.fontSans)
})

test('an extra colour gets the five names', () => {
  const { tokens } = read({ colors: { success: 'emerald' } })
  assert.equal(tokens?.color.light.sets.success.DEFAULT, tailwind.palettes.emerald['700'])
  assert.equal(tokens?.palette.success, 'emerald')
})

test('an own scale is normalised and named after its colour', () => {
  const own = Object.fromEntries(STEPS.map(s => [s, tailwind.palettes.blue[s].toUpperCase()]))
  own['50'] = '#EEF'
  const { tokens, issues } = read({ primary: own })
  assert.deepEqual(issues, [])
  assert.equal(tokens?.palette.primary, 'primary')
  assert.equal(tokens?.palettes.primary['50'], '#eeeeff')
  assert.equal(tokens?.color.light.sets.primary.DEFAULT, '#155dfc')
})

test('a misspelt palette suggests the closest name', () => {
  assert.match(message({ primary: 'indgo' }, 'theme.primary'), /did you mean 'indigo'/)
})

test('an own scale missing a step names the step', () => {
  const own: Record<string, string> = Object.fromEntries(
    STEPS.map(s => [s, tailwind.palettes.blue[s]]),
  )
  delete own['950']
  assert.ok(paths({ primary: own }).includes('theme.primary.950'))
})

test('a bad hex in an own scale names the step', () => {
  const own: Record<string, string> = Object.fromEntries(
    STEPS.map(s => [s, tailwind.palettes.blue[s]]),
  )
  own['500'] = '2b7fff'
  assert.ok(paths({ primary: own }).includes('theme.primary.500'))
})

test('z must keep popover above modal', () => {
  assert.match(message({ z: { popover: 1300 } }, 'theme.z.popover'), /above z\.modal \(1400\)/)
})

test('a scale with no readable step asks for an override', () => {
  const pale = Object.fromEntries(STEPS.map(s => [s, '#fef9c3']))
  assert.match(message({ primary: pale }, 'theme.primary'), /override/)
})

test("readTokens no longer reports Mantine's 900 rule: a DEFAULT on step 950 resolves", () => {
  const onlyDark = Object.fromEntries(STEPS.map(s => [s, s === '950' ? '#1e3a8a' : '#fef9c3']))
  const { tokens, issues } = read({ primary: onlyDark })
  assert.equal(issues.filter(i => i.level === 'error').length, 0)
  assert.equal(tokens?.step.light.primary, '950')
})

test('an extra colour may not reuse a neutral or role name', () => {
  assert.ok(paths({ colors: { background: 'red' } }).includes('theme.colors.background'))
  assert.ok(paths({ colors: { primary: 'red' } }).includes('theme.colors.primary'))
})

test("radiusFrom: a number takes its neighbours on Tailwind's radius scale", () => {
  assert.deepEqual(radiusFrom(undefined), { sm: 4, md: 6, lg: 8 })
  assert.deepEqual(radiusFrom(8), { sm: 6, md: 8, lg: 12 })
  assert.deepEqual(radiusFrom(10), { sm: 8, md: 10, lg: 12 })
  assert.deepEqual(radiusFrom(2), { sm: 2, md: 2, lg: 4 })
  assert.deepEqual(radiusFrom({ lg: 16 }), { sm: 4, md: 6, lg: 16 })
})

test('override replaces exactly the named values', () => {
  const { tokens, issues } = read({
    override: { dark: { mutedForeground: 'gray.300', primary: { subtle: '#1e1a4d' } } },
  })
  assert.deepEqual(issues, [])
  assert.equal(tokens?.color.dark.neutral.mutedForeground, tailwind.palettes.gray['300'])
  assert.equal(tokens?.color.dark.sets.primary.subtle, '#1e1a4d')
  assert.equal(tokens?.color.dark.sets.primary.DEFAULT, '#51a2ff')
  assert.equal(tokens?.color.light.neutral.mutedForeground, '#4a5565')
})

test('the ring follows an overridden primary, unless the ring is overridden too', () => {
  assert.equal(
    read({ override: { light: { primary: { DEFAULT: '#7c3aed' } } } }).tokens?.color.light.neutral
      .ring,
    '#7c3aed',
  )
  assert.equal(
    read({ override: { light: { primary: { DEFAULT: '#7c3aed' }, ring: '#000000' } } }).tokens
      ?.color.light.neutral.ring,
    '#000000',
  )
})

test("override refers to the theme's own roles first", () => {
  const { tokens } = read({ gray: 'zinc', override: { light: { border: 'gray.300' } } })
  assert.equal(tokens?.color.light.neutral.border, tailwind.palettes.zinc['300'])
})

test('a bad override value names its path', () => {
  assert.ok(
    paths({ override: { dark: { mutedForeground: 'gray.999' } } }).includes(
      'theme.override.dark.mutedForeground',
    ),
  )
  assert.ok(paths({ override: { dark: { nope: '#000000' } } }).includes('theme.override.dark.nope'))
})

test('hookTokens flattens one mode for useToken', () => {
  const { tokens } = read({})
  assert.ok(tokens)
  const t = hookTokens(tokens, 'dark')
  assert.equal((t.color.primary as { DEFAULT: string }).DEFAULT, '#51a2ff')
  assert.equal(t.color.background, '#030712')
  assert.equal(t.color.ring, '#51a2ff')
  assert.equal(t.z.modal, 1400)
})

test('readTokens lists every issue in config order', () => {
  const theme = {
    primary: 'indgo',
    danger: { 50: '#fff' },
    colors: { background: 'red', brand: 'nope' },
    z: { popover: 1300 },
    override: { light: { primary: 'blue.500', border: 'x' } },
  } as unknown as ThemeInput
  const missingDanger = STEPS.slice(1).map(step => `theme.danger.${step}`)
  assert.deepEqual(paths(theme), [
    'theme.primary',
    ...missingDanger,
    'theme.colors.background',
    'theme.colors.brand',
    'theme.z.popover',
    'theme.override.light.primary',
    'theme.override.light.border',
  ])
})

test('a gray with no readable step stops with an issue on theme.gray', () => {
  const flat = Object.fromEntries(STEPS.map(step => [step, '#777777']))
  assert.ok(paths({ gray: flat }).includes('theme.gray'))
})

test('an override of a colour set needs set names with colours', () => {
  const theme = {
    override: { light: { primary: 'blue.500', danger: { glow: 'red.500', hover: 'nope' } } },
  } as unknown as ThemeInput
  assert.deepEqual(paths(theme), [
    'theme.override.light.primary',
    'theme.override.light.danger.glow',
    'theme.override.light.danger.hover',
  ])
  assert.match(message(theme, 'theme.override.light.primary'), /is a colour: give its names/)
})

test('an unknown gray leaves no colours to pick and is the only colour issue', () => {
  assert.deepEqual(paths({ gray: 'nope' }), ['theme.gray'])
})
