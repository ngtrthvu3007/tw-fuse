import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  hexToOklch,
  oklchToHex,
  parseTailwindTheme,
  scaleFromColor,
} from '../../../src/core/palettes.ts'
import { STEPS } from '../../../src/types.ts'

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

test('hexToOklch reverses oklchToHex', () => {
  const [lightness, chroma, hue] = hexToOklch('#155dfc')
  assert.equal(oklchToHex(lightness, chroma, hue), '#155dfc')
})

test('scaleFromColor: the colour sits at 500, lighter above, darker below, all in sRGB', () => {
  const { palettes } = parseTailwindTheme(
    readFileSync(new URL('../../fixtures/tailwind-theme.css', import.meta.url), 'utf8'),
  )
  const scale = scaleFromColor('#7c63ff', palettes)
  assert.equal(scale['500'], '#7c63ff')
  assert.deepEqual(Object.keys(scale), [...STEPS])
  const lightness = STEPS.map(step => hexToOklch(scale[step])[0])
  for (let index = 1; index < lightness.length; index++) {
    assert.ok(lightness[index] < lightness[index - 1], `step ${STEPS[index]} is darker`)
  }
  assert.ok(lightness[0] > 0.95 && lightness.at(-1)! < 0.35)
})

test('scaleFromColor: a gray stays gray', () => {
  const { palettes } = parseTailwindTheme(
    readFileSync(new URL('../../fixtures/tailwind-theme.css', import.meta.url), 'utf8'),
  )
  const scale = scaleFromColor('#777777', palettes)
  for (const step of STEPS) {
    assert.ok(hexToOklch(scale[step])[1] < 0.02, step)
  }
})

test('scaleFromColor: a colour at the edge of sRGB keeps every step inside it', () => {
  const { palettes } = parseTailwindTheme(css)
  const scale = scaleFromColor('#00ff00', palettes)
  assert.equal(scale['500'], '#00ff00')
  for (const step of STEPS) {
    const [lightness, chroma, hue] = hexToOklch(scale[step])
    assert.equal(oklchToHex(lightness, chroma, hue), scale[step], `step ${step} round-trips`)
  }
})
