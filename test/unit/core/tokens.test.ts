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

test('defaults: blue / red / stone, Chakra z scale, Tailwind radius and font', () => {
  const { tokens, issues } = read({})
  assert.deepEqual(issues, [])
  assert.ok(tokens)
  assert.equal(tokens.color.light.sets.primary.DEFAULT, '#155dfc')
  assert.equal(tokens.color.light.neutral.ring, '#155dfc')
  assert.equal(tokens.color.dark.neutral.ring, '#51a2ff')
  assert.equal(tokens.color.dark.sets.danger.DEFAULT, '#ff6467')
  assert.equal(tokens.palette.primary, 'blue')
  assert.equal(tokens.palette.gray, 'stone')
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
  assert.equal(tokens?.color.dark.neutral.mutedForeground, tailwind.palettes.stone['300'])
  assert.equal(tokens?.color.dark.sets.primary.subtle, '#1e1a4d')
  assert.equal(tokens?.color.dark.sets.primary.DEFAULT, '#51a2ff')
  assert.equal(tokens?.color.light.neutral.mutedForeground, '#57534d')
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
  assert.equal(t.color.background, '#0c0a09')
  assert.equal(t.color.ring, '#51a2ff')
  assert.equal(t.z.modal, 1400)
  // Tailwind's own without a library, as tw-fuse.css writes them
  assert.deepEqual(t.motion, { duration: 150, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' })
  assert.deepEqual(t.breakpoints, tailwind.breakpoints)
})

test("hookTokens carries the theme's motion, the library's, and the library's breakpoints", () => {
  const library = { duration: 250, easing: 'ease' }
  const own = readTokens({ theme: { motion: { duration: 400 } }, tailwind, motion: library })
    .tokens!
  assert.deepEqual(hookTokens(own, 'light').motion, { duration: 400, easing: 'ease' })
  const kept = readTokens({ theme: {}, tailwind, motion: library, breakpoints: { sm: 600 } })
    .tokens!
  assert.deepEqual(hookTokens(kept, 'light').motion, library)
  assert.deepEqual(hookTokens(kept, 'light').breakpoints, { sm: 600 })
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

const warnings = (theme: ThemeInput) =>
  read(theme)
    .issues.filter(issue => issue.level === 'warning')
    .map(issue => `${issue.path}: ${issue.message}`)

test('a named palette keeps its name: roles point at it, its steps become classes', () => {
  const brand = Object.fromEntries(STEPS.map(s => [s, tailwind.palettes.violet[s]]))
  const { tokens, issues } = read({ palettes: { brand }, primary: 'brand' })
  assert.deepEqual(issues, [])
  assert.equal(tokens?.palette.primary, 'brand')
  assert.deepEqual(tokens?.ownPalettes, ['brand'])
  assert.equal(tokens?.palettes.brand['600'], tailwind.palettes.violet['600'])
})

test('one hex colour is a palette too: 11 steps with the colour at 500', () => {
  const { tokens, issues } = read({ palettes: { brand: '#7c63ff' }, primary: 'brand' })
  assert.deepEqual(issues, [])
  assert.equal(tokens?.palettes.brand['500'], '#7c63ff')
  const direct = read({ primary: '#7C63FF' }).tokens
  assert.equal(direct?.palette.primary, 'primary')
  assert.equal(direct?.palettes.primary['500'], '#7c63ff')
})

test('a bad named palette is reported at its own path', () => {
  assert.ok(
    paths({ palettes: { brand: { 50: '#fff' } }, primary: 'brand' }).includes(
      'theme.palettes.brand.100',
    ),
  )
  assert.match(
    message({ palettes: { brand: 42 } } as unknown as ThemeInput, 'theme.palettes.brand'),
    /11 steps or one #hex colour/,
  )
})

test('an unknown key is a warning with the closest name, and changes nothing', () => {
  const theme = { primry: 'indigo', z: { modl: 1 }, focus: { widht: 3 }, radius: { md: 6, xl: 9 } }
  assert.deepEqual(warnings(theme as unknown as ThemeInput), [
    "theme.primry: unknown key, ignored (did you mean 'primary'?)",
    'theme.radius.xl: unknown key, ignored',
    "theme.z.modl: unknown key, ignored (did you mean 'modal'?)",
    "theme.focus.widht: unknown key, ignored (did you mean 'width'?)",
  ])
  assert.ok(read(theme as unknown as ThemeInput).tokens)
})

test('an override can name a step of a named palette', () => {
  const { tokens, issues } = read({
    palettes: { brand: '#7c63ff' },
    primary: 'brand',
    override: { light: { primary: { DEFAULT: 'brand.500' }, mutedForeground: 'brand.700' } },
  })
  assert.deepEqual(issues, [])
  assert.equal(tokens?.color.light.sets.primary.DEFAULT, '#7c63ff')
  assert.equal(tokens?.color.light.neutral.mutedForeground, tokens?.palettes.brand['700'])
})

test('$-prefixed keys are never warned about', () => {
  assert.deepEqual(
    warnings({ $description: 'x', z: { $type: 'number' } } as unknown as ThemeInput),
    [],
  )
})

test('motion: none without theme.motion; a key left out keeps the library value', () => {
  const library = { duration: 250, easing: 'ease' }
  assert.equal(readTokens({ theme: {}, tailwind, motion: library }).tokens?.motion, undefined)
  const given = readTokens({ theme: { motion: { duration: 400 } }, tailwind, motion: library })
  assert.deepEqual(given.tokens?.motion, { duration: 400, easing: 'ease' })
  // a library without its own: Tailwind's
  assert.deepEqual(read({ motion: { easing: 'linear' } }).tokens?.motion, {
    duration: 150,
    easing: 'linear',
  })
})

test('motion: a bad duration or easing is an error at its path; an unknown key a warning', () => {
  const theme = { motion: { duration: -1, easing: ' ', speed: 2 } } as ThemeInput
  assert.match(message(theme, 'theme.motion.duration'), /expected milliseconds \(≥ 0\); got -1/)
  assert.match(message(theme, 'theme.motion.easing'), /expected a CSS timing function; got " "/)
  assert.match(message(theme, 'theme.motion.speed'), /unknown key/)
  assert.ok(
    paths({ motion: { duration: '200ms' } } as unknown as ThemeInput).includes(
      'theme.motion.duration',
    ),
  )
  assert.ok(paths({ motion: { duration: Infinity } }).includes('theme.motion.duration'))
})
