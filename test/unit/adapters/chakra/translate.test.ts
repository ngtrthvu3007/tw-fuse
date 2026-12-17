import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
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
    _light: '#6a7282',
    _dark: '#6a7282',
  })
  assert.deepEqual(c.semanticTokens.colors.border.error.value, {
    _light: '#c10007',
    _dark: '#ff6467',
  })
  assert.deepEqual(c.semanticTokens.colors.bg.DEFAULT.value, {
    _light: '#ffffff',
    _dark: '#101828',
  })
  assert.equal(c.semanticTokens.radii.l2.value, '{radii.md}')
  assert.equal(c.tokens.radii.md.value, '6px')
  assert.equal(c.tokens.zIndex.modal.value, 1400)
  assert.equal(c.tokens.colors.primary['600'].value, '#155dfc')
  // Chakra's own bg.emphasized, fg.subtle … read its gray: the theme's, not zinc
  assert.equal(c.tokens.colors.gray['800'].value, tailwind.palettes.gray['800'])
  assert.equal(c.semanticTokens.colors.gray, undefined)
  assert.deepEqual(
    c.semanticTokens.colors.border.emphasized,
    c.semanticTokens.colors.border.control,
    'checkboxes and radios outline with it',
  )
})
