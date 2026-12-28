import { test } from 'node:test'
import assert from 'node:assert/strict'
import { contrast, mix, normalizeHex } from '../../../src/core/contrast.ts'

test('contrast of white on black is 21', () => {
  assert.equal(contrast('#ffffff', '#000000'), 21)
})

test('contrast is symmetric and matches WCAG for blue-600 on white', () => {
  assert.equal(contrast('#155dfc', '#ffffff').toFixed(2), '5.25')
  assert.equal(contrast('#ffffff', '#155dfc').toFixed(2), '5.25')
})

test('normalizeHex accepts #rgb and uppercase, lowercases to #rrggbb', () => {
  assert.equal(normalizeHex('#FFF'), '#ffffff')
  assert.equal(normalizeHex('#1D4ED8'), '#1d4ed8')
})

test('normalizeHex rejects a missing # and an alpha channel', () => {
  assert.equal(normalizeHex('1d4ed8'), null)
  assert.equal(normalizeHex('#1d4ed880'), null)
  assert.equal(normalizeHex('blue'), null)
})

test('mix moves a share of the way to the second colour, channel by channel', () => {
  assert.equal(mix('#000000', '#ffffff', 50), '#808080')
  assert.equal(mix('#0a0000', '#000000', 50), '#050000')
  assert.equal(mix('#ffffff', '#000000', 10), '#e6e6e6')
})
