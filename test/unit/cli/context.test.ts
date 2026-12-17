import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { findInstalled, nodeContext } from '../../../src/cli/index.ts'
import { fakeContext } from '../../helpers/fake-context.ts'

test('the fake fs round-trips write, read, exists and list', () => {
  const { ctx } = fakeContext()
  ctx.fs.mkdir('/app/out')
  ctx.fs.write('/app/out/a.txt', 'hello')
  assert.equal(ctx.fs.read('/app/out/a.txt'), 'hello')
  assert.equal(ctx.fs.read('/app/out/missing.txt'), null)
  assert.ok(ctx.fs.exists('/app/out/a.txt'))
  assert.deepEqual(ctx.fs.list('/app/out'), ['a.txt'])
})

test('importConfig of the fake returns the config object it was given', async () => {
  const { ctx, dir } = fakeContext({ config: { library: 'antd' } })
  assert.deepEqual(await ctx.importConfig(join(dir, 'tw-fuse.config.ts')), { library: 'antd' })
})

test('findInstalled walks up to a parent node_modules', () => {
  const { ctx } = fakeContext({ root: '/repo', dir: '/repo/apps/web' })
  assert.equal(findInstalled(ctx.fs, '/repo/apps/web', 'react')?.dir, '/repo/node_modules/react')
})

test('nodeContext imports a real config file', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'tw-fuse-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  writeFileSync(join(dir, 'tw-fuse.config.ts'), "export default { library: 'mui' }\n")
  const ctx = nodeContext({ cwd: dir, yes: false, install: false })
  assert.deepEqual(await ctx.importConfig(join(dir, 'tw-fuse.config.ts')), { library: 'mui' })
})

test('a config in a package without "type" loads without Node\'s reparsing warning', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'tw-fuse-'))
  const warnings: string[] = []
  const onWarning = (warning: Error) => warnings.push(warning.message)
  process.on('warning', onWarning)
  t.after(() => {
    process.off('warning', onWarning)
    rmSync(dir, { recursive: true, force: true })
  })
  writeFileSync(join(dir, 'package.json'), '{"name":"app"}')
  writeFileSync(join(dir, 'tw-fuse.config.ts'), "export default { library: 'mui' }\n")
  const ctx = nodeContext({ cwd: dir, yes: false, install: false })
  await ctx.importConfig(join(dir, 'tw-fuse.config.ts'))
  await new Promise(done => setImmediate(done))
  assert.deepEqual(warnings, [])
  process.emitWarning('still heard')
  await new Promise(done => setImmediate(done))
  assert.deepEqual(warnings, ['still heard'])
})
