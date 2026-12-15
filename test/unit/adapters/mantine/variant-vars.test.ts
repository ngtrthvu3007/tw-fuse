import { test } from 'node:test'
import assert from 'node:assert/strict'
import { variantVars } from '../../../../src/adapters/mantine/variant-vars.ts'

test('light, subtle and outline variants of every theme colour read the token values', () => {
  const vars = variantVars(['primary', 'danger', 'dark'])
  assert.equal(vars['--mantine-color-primary-light-color'], 'var(--fuse-primary)')
  assert.equal(vars['--mantine-color-primary-light'], 'var(--fuse-primary-subtle)')
  assert.equal(vars['--mantine-color-danger-outline'], 'var(--fuse-danger)')
  assert.equal(vars['--mantine-color-danger-outline-hover'], 'var(--fuse-danger-subtle)')
  assert.match(
    vars['--mantine-color-danger-light-hover'],
    /var\(--fuse-danger\).*var\(--fuse-danger-subtle\)/,
  )
  assert.equal(vars['--mantine-color-dark-light-color'], undefined)
})
