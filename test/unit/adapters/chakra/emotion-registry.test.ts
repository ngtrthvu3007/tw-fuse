import { test } from 'node:test'
import assert from 'node:assert/strict'
import { closeLayerStatements } from '../../../../src/adapters/chakra/layer-statements.ts'

test('a bare @layer statement gets its semicolon; blocks are left alone', () => {
  assert.equal(
    closeLayerStatements('@layer chakra.reset@layer chakra.base{html{color:red}}'),
    '@layer chakra.reset;@layer chakra.base{html{color:red}}',
  )
  assert.equal(closeLayerStatements('@layer a, b'), '@layer a, b;')
  assert.equal(closeLayerStatements('@layer chakra.base{a{b:c}}'), '@layer chakra.base{a{b:c}}')
})
