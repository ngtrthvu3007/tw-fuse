import { test } from 'node:test'
import assert from 'node:assert/strict'
import { merge } from '../../../../src/adapters/mui/merge.ts'

test('a styleOverrides function from the user keeps working next to ours', () => {
  const user = {
    components: { MuiOutlinedInput: { styleOverrides: { root: () => ({ fontStyle: 'italic' }) } } },
  }
  const ours = {
    components: {
      MuiOutlinedInput: { styleOverrides: { root: { backgroundColor: 'var(--fuse-surface)' } } },
    },
  }
  const root = (merge(user, ours) as typeof user).components.MuiOutlinedInput.styleOverrides.root
  assert.equal(typeof root, 'function')
  assert.deepEqual(root(), { fontStyle: 'italic', backgroundColor: 'var(--fuse-surface)' })
})
