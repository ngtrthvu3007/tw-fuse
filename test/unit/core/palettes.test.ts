import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { oklchToHex, parseTailwindTheme } from '../../../src/core/palettes.ts'

const css = readFileSync(new URL('../../fixtures/tailwind-theme.css', import.meta.url), 'utf8')

test('oklchToHex converts Tailwind v4 blue-600', () => {
  assert.equal(oklchToHex(0.546, 0.245, 262.881), '#155dfc')
})

test('parseTailwindTheme reads the palettes as hex, clipping colours outside sRGB', () => {
  const { palettes } = parseTailwindTheme(css)
  assert.equal(palettes.blue['600'], '#155dfc')
  assert.equal(palettes.red['600'], '#e7000b')
  assert.equal(palettes.gray['50'], '#f9fafb')
  assert.equal(palettes.indigo['950'], '#1e1a4d')
  assert.ok(Object.keys(palettes).includes('slate'))
  assert.ok(Object.keys(palettes).includes('zinc'))
})

test('parseTailwindTheme keeps only palettes with all 11 steps', () => {
  const { palettes } = parseTailwindTheme(css)
  for (const [name, scale] of Object.entries(palettes)) {
    assert.equal(Object.keys(scale).length, 11, name)
  }
})

test('parseTailwindTheme reads --font-sans as one line', () => {
  const { fontSans } = parseTailwindTheme(css)
  assert.ok(fontSans.startsWith('-apple-system'), fontSans)
  assert.ok(!fontSans.includes('\n'))
})

test('a colour variable on a step Tailwind does not have is ignored', () => {
  const css = '--color-red-1000: oklch(50% 0.1 20);'
  assert.deepEqual(parseTailwindTheme(css).palettes, {})
})
