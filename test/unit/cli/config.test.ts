import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadConfig } from '../../../src/cli/index.ts'
import { fakeContext } from '../../helpers/fake-context.ts'

test('rejects a library the registry does not know', async () => {
  const { ctx, dir } = fakeContext({ config: { library: 'shadcn' } })
  const { config, issues } = await loadConfig(dir, ctx)
  assert.equal(config, undefined)
  assert.equal(issues[0].path, 'library')
  assert.match(issues[0].message, /antd, mui, mantine, chakra/)
})

test('accepts a library added to the registry', async () => {
  const fake = fakeContext({ config: { library: 'fifth' } })
  const ctx = { ...fake.ctx, adapters: { ...fake.ctx.adapters, fifth: fake.ctx.adapters.antd } }
  assert.deepEqual((await loadConfig(fake.dir, ctx)).config, { library: 'fifth' })
})

test('a config that cannot be imported, or does not export an object, is an error', async () => {
  const broken = fakeContext({ config: new Error('Unexpected token') })
  assert.match(
    (await loadConfig(broken.dir, broken.ctx)).issues[0].message,
    /cannot load: Unexpected token/,
  )
  const notObject = fakeContext({ config: 42 })
  assert.match(
    (await loadConfig(notObject.dir, notObject.ctx)).issues[0].message,
    /default export must be the config object/,
  )
  const missing = fakeContext()
  assert.match((await loadConfig(missing.dir, missing.ctx)).issues[0].message, /not found/)
})

test('a config that still has tokens is told where the path goes now', async () => {
  const { ctx, dir } = fakeContext({ config: { library: 'antd', tokens: './design.dtcg.json' } })
  const { config, issues } = await loadConfig(dir, ctx)
  assert.equal(config, undefined)
  assert.deepEqual(issues, [
    {
      level: 'error',
      path: 'tokens',
      message: "tokens was removed: put the path in theme: './x.json'",
    },
  ])
})

test('breakpoints takes tailwind or library; anything else is an error', async () => {
  for (const breakpoints of ['tailwind', 'library']) {
    const { ctx, dir } = fakeContext({ config: { library: 'mui', breakpoints } })
    assert.deepEqual((await loadConfig(dir, ctx)).issues, [])
  }

  const { ctx, dir } = fakeContext({ config: { library: 'mui', breakpoints: true } })
  const { config, issues } = await loadConfig(dir, ctx)
  assert.equal(config, undefined)
  assert.deepEqual(issues, [
    { level: 'error', path: 'breakpoints', message: 'expected one of tailwind, library; got true' },
  ])
})
