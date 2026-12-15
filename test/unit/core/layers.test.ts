import { test } from 'node:test'
import assert from 'node:assert/strict'
import { layerStatement, resolveLayers } from '../../../src/core/layers.ts'

const messages = (layers: string[]) =>
  resolveLayers(layers, 'antd')
    .issues.map(i => i.message)
    .join(' | ')

test('the default order puts the library between base and components', () => {
  const r = resolveLayers(undefined, 'antd')
  assert.deepEqual(r.order, ['theme', 'base', 'antd', 'components', 'utilities'])
  assert.deepEqual(r.issues, [])
})

test('library below base is an error', () => {
  assert.match(messages(['theme', 'library', 'base', 'components', 'utilities']), /after base/)
})

test('theme must come first', () => {
  assert.match(
    messages(['base', 'theme', 'library', 'components', 'utilities']),
    /theme must come first/,
  )
})

test('a duplicate or a missing layer is an error', () => {
  assert.match(
    messages(['theme', 'base', 'library', 'components', 'utilities', 'utilities']),
    /utilities/,
  )
  assert.match(messages(['theme', 'base', 'components', 'utilities']), /library/)
})

test('library above utilities is allowed, with a note', () => {
  const r = resolveLayers(['theme', 'base', 'components', 'utilities', 'library'], 'mui')
  assert.deepEqual(r.issues, [])
  assert.equal(r.notes.length, 1)
  assert.match(r.notes[0], /only ! utilities/)
  assert.deepEqual(r.order, ['theme', 'base', 'components', 'utilities', 'mui'])
})

test("the user's own layers pass through", () => {
  const r = resolveLayers(
    ['theme', 'base', 'reset', 'library', 'components', 'utilities'],
    'chakra',
  )
  assert.deepEqual(r.order, ['theme', 'base', 'reset', 'chakra', 'components', 'utilities'])
})

test('layerStatement', () => {
  assert.equal(
    layerStatement(['theme', 'base', 'antd', 'components', 'utilities']),
    '@layer theme, base, antd, components, utilities;',
  )
})
