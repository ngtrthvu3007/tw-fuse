import { test } from 'node:test'
import assert from 'node:assert/strict'
import { adapters, LIBRARIES } from '../../../src/adapters/index.ts'
import { LIBRARIES as PUBLIC_LIBRARIES } from '../../../src/index.ts'

test("every manifest's name equals its registry key", () => {
  for (const [key, adapter] of Object.entries(adapters)) {
    assert.equal(adapter.name, key)
  }
})

test('LIBRARIES is the registry, in order, and the public API exports the same list', () => {
  assert.deepEqual(LIBRARIES, ['antd', 'mui', 'mantine', 'chakra'])
  assert.deepEqual(PUBLIC_LIBRARIES, LIBRARIES)
})
