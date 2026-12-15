import { test } from 'node:test'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { generate } from '../../../src/cli/index.ts'
import { fakeAdapter } from '../../helpers/fake-adapter.ts'
import { fakeContext } from '../../helpers/fake-context.ts'

test('a fifth adapter needs no change outside src/adapters: the registry is enough', async () => {
  const fake = fakeContext({ config: { library: 'fifth' } })
  const { adapter, validated } = fakeAdapter()
  const ctx = { ...fake.ctx, adapters: { ...fake.ctx.adapters, fifth: adapter } }
  // exit 1: fifth-ui is not installed, and generate names it
  assert.equal(await generate(fake.dir, ctx), 1)
  const file = (name: string) => fake.files.get(join(fake.dir, 'tw-fuse', name))!
  assert.match(file('tw-fuse.css'), /^@layer theme, base, fifth, components, utilities;$/m)
  assert.match(file('theme.ts'), /\/\/ fifth-ui types marker/)
  assert.match(file('theme.ts'), /"primary": "#155dfc"/)
  assert.match(file('provider.tsx'), /from 'fifth-ui\/fuse'/)
  assert.equal(validated.length, 1)
  assert.match(fake.text(), /fifth-ui@\^1/)
})
