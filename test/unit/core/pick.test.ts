import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { contrast } from '../../../src/core/contrast.ts'
import { parseTailwindTheme } from '../../../src/core/palettes.ts'
import {
  contrastFailures,
  hiddenTints,
  pageColors,
  pickColorSet,
  pickNeutral,
  stepOrder,
  strongTint,
} from '../../../src/core/pick.ts'
import { readTokens } from '../../../src/core/tokens.ts'
import { STEPS, type Scale } from '../../../src/types.ts'

const { palettes } = parseTailwindTheme(
  readFileSync(new URL('../../fixtures/tailwind-theme.css', import.meta.url), 'utf8'),
)
const gray = palettes.gray
const light = pageColors(gray, 'light')
const dark = pageColors(gray, 'dark')

test('stepOrder: closest to 500 first, ties go away from the surface', () => {
  assert.deepEqual(stepOrder('light'), [
    '500',
    '600',
    '400',
    '700',
    '300',
    '800',
    '200',
    '900',
    '100',
    '950',
    '50',
  ])
  assert.deepEqual(stepOrder('dark'), [
    '500',
    '400',
    '600',
    '300',
    '700',
    '200',
    '800',
    '100',
    '900',
    '50',
    '950',
  ])
})

test('pageColors: light = gray-50 + white, dark = gray-950 + gray-900', () => {
  assert.deepEqual(light, { background: '#f9fafb', surface: '#ffffff' })
  assert.deepEqual(dark, { background: '#030712', surface: '#101828' })
})

test('blue in light: 600 + white, hover / active one and two steps darker', () => {
  const r = pickColorSet(palettes.blue, 'light', light)
  assert.equal(r?.step, '600')
  assert.deepEqual(r?.set, {
    DEFAULT: '#155dfc',
    foreground: '#ffffff',
    hover: '#1447e6',
    active: '#193cb8',
    subtle: '#eff6ff',
  })
})

test('blue in dark: 400 + blue-950, hover / active lighter', () => {
  const r = pickColorSet(palettes.blue, 'dark', dark)
  assert.equal(r?.step, '400')
  assert.deepEqual(r?.set, {
    DEFAULT: '#51a2ff',
    foreground: '#162456',
    hover: '#8ec5ff',
    active: '#bedbff',
    subtle: '#162456',
  })
})

test('red: 700 + white in light (600 is under 4.5:1 on its own subtle), 400 + red-950 in dark', () => {
  const l = pickColorSet(palettes.red, 'light', light)
  const d = pickColorSet(palettes.red, 'dark', dark)
  assert.equal(l?.step, '700')
  assert.equal(l?.set.foreground, '#ffffff')
  assert.equal(d?.step, '400')
  assert.equal(d?.set.foreground, '#460809')
})

test('indigo in dark: 500 + white passes on the page but its hover fails, so 400 + indigo-950', () => {
  const r = pickColorSet(palettes.indigo, 'dark', dark)
  assert.equal(r?.step, '400')
  assert.equal(r?.set.foreground, palettes.indigo['950'])
})

test('yellow in light: 700 + white', () => {
  const r = pickColorSet(palettes.yellow, 'light', light)
  assert.equal(r?.step, '700')
  assert.equal(r?.set.foreground, '#ffffff')
})

test('DEFAULT is readable as text on its own subtle background', () => {
  for (const name of ['red', 'blue', 'emerald', 'amber', 'indigo']) {
    for (const [mode, page] of [
      ['light', light],
      ['dark', dark],
    ] as const) {
      const set = pickColorSet(palettes[name], mode, page)?.set
      assert.ok(set && contrast(set.DEFAULT, set.subtle) >= 4.5, `${name} ${mode}`)
    }
  }
})

test('a scale with no readable step gives null', () => {
  const pale = Object.fromEntries(STEPS.map(s => [s, '#fef9c3'])) as Scale
  assert.equal(pickColorSet(pale, 'light', light), null)
})

test('gray neutrals in light', () => {
  const r = pickNeutral(gray, 'light')
  assert.equal(r?.steps.mutedForeground, '600')
  assert.equal(r?.steps.input, '500')
  assert.deepEqual(r?.neutral, {
    background: '#f9fafb',
    surface: '#ffffff',
    foreground: '#101828',
    muted: '#f3f4f6',
    mutedForeground: '#4a5565',
    border: '#e5e7eb',
    input: '#6a7282',
    disabledForeground: '#6a7282',
  })
})

test('gray neutrals in dark', () => {
  const r = pickNeutral(gray, 'dark')
  assert.equal(r?.steps.mutedForeground, '400')
  assert.deepEqual(r?.neutral, {
    background: '#030712',
    surface: '#101828',
    foreground: '#f9fafb',
    muted: '#1e2939',
    mutedForeground: '#99a1af',
    border: '#1e2939',
    input: '#6a7282',
    disabledForeground: '#6a7282',
  })
})

test('disabledForeground: 3:1 on muted and the page, and weaker than mutedForeground', () => {
  for (const name of ['stone', 'gray', 'neutral', 'zinc', 'slate']) {
    for (const mode of ['light', 'dark'] as const) {
      const { muted, background, surface, mutedForeground, disabledForeground } = pickNeutral(
        palettes[name],
        mode,
      )!.neutral
      const label = `${name} ${mode}`
      for (const ground of [muted, background, surface]) {
        assert.ok(contrast(disabledForeground, ground) >= 3, label)
      }
      assert.ok(contrast(disabledForeground, muted) < contrast(mutedForeground, muted), label)
    }
  }
})

test('contrastFailures: none for the default theme', () => {
  const { tokens } = readTokens({ theme: {}, tailwind: { palettes, fontSans: '' } })
  assert.deepEqual(contrastFailures(tokens!), [])
})

test('contrastFailures: an override that makes text unreadable is named with its pair', () => {
  const { tokens } = readTokens({
    theme: {
      override: {
        light: { foreground: '#eeeeee', disabledForeground: 'gray.300' },
        dark: { input: 'gray.900' },
      },
    },
    tailwind: { palettes, fontSans: '' },
  })
  const failures = contrastFailures(tokens!)
  assert.ok(
    failures.some(line =>
      /^light foreground #eeeeee on background #fafaf9: 1\.\d+:1 < 4\.5:1$/.test(line),
    ),
    failures.join('\n'),
  )
  assert.ok(
    failures.some(line =>
      /^light disabledForeground #\w+ on muted #\w+: 1\.\d+:1 < 3:1$/.test(line),
    ),
    failures.join('\n'),
  )
  assert.ok(
    failures.some(line => /^dark input #1c1917 on surface #1c1917: 1(\.0+)?:1 < 3:1$/.test(line)),
    failures.join('\n'),
  )
})

test('strongTint mixes the colour into subtle, as far as it stays readable, else keeps subtle', () => {
  const set = { DEFAULT: '#155dfc', foreground: '', hover: '', active: '', subtle: '#eff6ff' }
  assert.equal(strongTint(set, 10, 3), '#d9e7ff')
  const readable = strongTint(set, 10, 4.5)
  assert.notEqual(readable, set.subtle)
  assert.ok(contrast(set.DEFAULT, readable) >= 4.5)
  assert.equal(strongTint({ ...set, subtle: '#155dfc' }, 10, 4.5), '#155dfc')
})

test('subtle in dark is lighter than the surface, for a gray palette or a grayish hex too', () => {
  const primaries = [...Object.keys(palettes), '#55657a', '#1a1a2e', '#000000', '#ffffff']
  for (const primary of primaries) {
    const { tokens } = readTokens({ theme: { primary }, tailwind: { palettes, fontSans: '' } })
    assert.ok(tokens, primary)
    const { DEFAULT, subtle } = tokens.color.dark.sets.primary
    assert.ok(contrast(DEFAULT, subtle) >= 4.5, primary)
    assert.deepEqual(hiddenTints(tokens), [], primary)
  }
})

test('hiddenTints names each subtle and muted that a new surface hides, in its mode only', () => {
  const read = (light: Record<string, string | object>) =>
    hiddenTints(
      readTokens({
        theme: { primary: '#55657a', override: { light } },
        tailwind: { palettes, fontSans: '' },
      }).tokens!,
    )
  assert.deepEqual(read({ surface: '#efeee9' }), [
    'light muted #f5f5f4 on surface #efeee9: it must be darker than the surface to show',
    'light primary.subtle #f8f9fb on surface #efeee9: it must be darker than the surface to show',
    'light danger.subtle #fef2f2 on surface #efeee9: it must be darker than the surface to show',
  ])
  const fixed = { primary: { subtle: '#e0e0de' }, danger: { subtle: '#f3dcdc' }, muted: '#e4e3de' }
  assert.deepEqual(read({ surface: '#efeee9', ...fixed }), [])
})
