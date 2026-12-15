import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { adapters } from '../../../src/adapters/index.ts'
import { codegen } from '../../../scripts/codegen.ts'

test('codegen output equals the union of manifests, sorted and without duplicates', () => {
  const out = codegen({ a: { modeAttributes: ['x', 'b'] }, b: { modeAttributes: ['x'] }, c: {} })
  assert.match(out, /export const MODE_ATTRIBUTES: readonly string\[\] = \["b","x"\]/)
})

test('the committed file matches the registry (run npm run codegen after changing a manifest)', () => {
  const committed = readFileSync(
    new URL('../../../src/runtime/mode-attributes.gen.ts', import.meta.url),
    'utf8',
  )
  assert.equal(committed, codegen(adapters))
})
