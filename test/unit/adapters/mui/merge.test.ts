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

test('a styleOverrides function from the user wins over our object and keeps what it leaves out', () => {
  const ours = { root: { color: 'red', outline: 'none' } }
  const user = { root: ({ big }: { big: boolean }) => ({ color: big ? 'blue' : 'green' }) }
  const { root } = merge(ours, user) as unknown as { root(props: object): object }
  assert.deepEqual(root({ big: true }), { color: 'blue', outline: 'none' })
})
