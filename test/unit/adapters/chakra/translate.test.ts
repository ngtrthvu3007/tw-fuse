import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { contrast } from '../../../../src/core/contrast.ts'
import { parseTailwindTheme } from '../../../../src/core/palettes.ts'
import { readTokens } from '../../../../src/core/tokens.ts'
import { translateChakra } from '../../../../src/adapters/chakra/translate.ts'

const tailwind = parseTailwindTheme(
  readFileSync(new URL('../../../fixtures/tailwind-theme.css', import.meta.url), 'utf8'),
)
const { tokens } = readTokens({ theme: {}, tailwind })

test('default theme: semantic tokens per mode, control border, radii and z', () => {
  assert.ok(tokens)
  const c = translateChakra(tokens)
  assert.deepEqual(c.semanticTokens.colors.primary.solid.value, {
    _light: '#155dfc',
    _dark: '#51a2ff',
  })
  assert.deepEqual(c.semanticTokens.colors.primary.contrast.value, {
    _light: '#ffffff',
    _dark: '#162456',
  })
  assert.deepEqual(c.semanticTokens.colors.primary.hover.value, {
    _light: '#1447e6',
    _dark: '#8ec5ff',
  })
  assert.deepEqual(c.semanticTokens.colors.border.control.value, {
    _light: '#79716b',
    _dark: '#79716b',
  })
  assert.deepEqual(c.semanticTokens.colors.border.error.value, {
    _light: '#c10007',
    _dark: '#ff6467',
  })
  assert.deepEqual(c.semanticTokens.colors.bg.DEFAULT.value, {
    _light: '#ffffff',
    _dark: '#1c1917',
  })
  assert.deepEqual(c.semanticTokens.colors.fg.disabled.value, {
    _light: '#79716b',
    _dark: '#79716b',
  })
  assert.equal(c.semanticTokens.radii.l2.value, '{radii.md}')
  assert.equal(c.tokens.radii.md.value, '6px')
  assert.equal(c.tokens.zIndex.modal.value, 1400)
  assert.equal(c.tokens.colors.primary['600'].value, '#155dfc')
  // Chakra's own bg.emphasized, fg.subtle … read its gray: the theme's, not zinc
  assert.equal(c.tokens.colors.gray['800'].value, tailwind.palettes.stone['800'])
  assert.deepEqual(
    c.semanticTokens.colors.border.emphasized,
    c.semanticTokens.colors.border.control,
    'checkboxes and radios outline with it',
  )
})

test("Chakra's status palettes are the theme's colours when it has them", () => {
  const colorsOf = (theme: object) =>
    translateChakra(readTokens({ theme, tailwind }).tokens!).semanticTokens.colors
  const plain = colorsOf({})
  assert.deepEqual(plain.red, plain.danger) // <Alert status="error">
  assert.equal(plain.green, undefined) // no success in the theme: Chakra's own
  const full = colorsOf({ colors: { success: 'emerald', warning: 'amber', info: 'sky' } })
  assert.deepEqual(full.green, full.success)
  assert.deepEqual(full.orange, full.warning)
  assert.deepEqual(full.blue, full.info)
  assert.deepEqual(full.fg.success, full.success.solid)
})

test('emphasized is a tint that differs from muted: a chosen segment and a finished step show', () => {
  const { bg, primary } = translateChakra(tokens!).semanticTokens.colors
  for (const mode of ['_light', '_dark'] as const) {
    assert.notEqual(bg.emphasized.value[mode], bg.muted.value[mode])
    const tick = contrast(primary.fg.value[mode], primary.emphasized.value[mode])
    assert.ok(tick >= 3, `${mode} ${tick}`)
  }
})

test('a gray button shows focus with the ring, not with gray-400', () => {
  const { gray, primary } = translateChakra(tokens!).semanticTokens.colors
  assert.deepEqual(gray, { focusRing: primary.focusRing })
})

test("theme.motion sets durations.moderate and the easing of Chakra's parts; none without it", () => {
  const still = translateChakra(tokens!)
  assert.equal(still.tokens.durations, undefined)
  assert.equal(still.globalCss, undefined)
  const moving = readTokens({ theme: { motion: { duration: 300, easing: 'linear' } }, tailwind })
  const theme = translateChakra(moving.tokens!)
  assert.deepEqual(theme.tokens.durations, { moderate: { value: '300ms' } })
  assert.deepEqual(theme.globalCss, {
    "[class*='chakra-']": { transitionTimingFunction: 'linear', animationTimingFunction: 'linear' },
  })
})

test('emphasized follows an overridden subtle', () => {
  const emphasized = (subtle: string) => {
    const theme = { override: { light: { primary: { subtle } } } }
    const { colors } = translateChakra(readTokens({ theme, tailwind }).tokens!).semanticTokens
    return colors.primary.emphasized.value._light
  }
  assert.notEqual(emphasized('#e0e0de'), emphasized('#eff6ff'))
})
