import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PassThrough, Writable } from 'node:stream'
import { findInstalled, nodeContext } from '../../../src/cli/index.ts'
import { select, selectLines } from '../../../src/cli/context.ts'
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
  const found = findInstalled(ctx.fs, '/repo/apps/web', 'react')?.dir
  assert.equal(found, join('/repo', 'node_modules', 'react'))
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

// a terminal stand-in: keys go in as escape codes, the screen is what was written
function terminal() {
  const modes: boolean[] = []
  const input = Object.assign(new PassThrough(), {
    setRawMode: (mode: boolean) => modes.push(mode),
  })
  let screen = ''
  const output = new Writable({
    write(chunk, _encoding, done) {
      screen += String(chunk)
      done()
    },
  })
  const press = (...keys: string[]) => {
    for (const key of keys) {
      input.write(key)
    }
  }
  return { input, output, modes, press, screen: () => screen }
}

const DOWN = '\x1b[B'
const UP = '\x1b[A'

test('select moves with the arrow keys, wraps around, and Enter picks', async () => {
  const t = terminal()
  const picked = select(t.input, t.output, { question: 'Which library?', choices: ['a', 'b', 'c'] })
  t.press(DOWN, DOWN, DOWN, UP, '\r')
  assert.equal(await picked, 'c')
  assert.deepEqual(t.modes, [true, false], 'raw mode on, then off again')
  assert.match(t.screen(), /\? Which library\? \(↑ ↓, Enter\)\n❯ a\n {2}b\n {2}c\n/)
  assert.match(
    t.screen(),
    /\? Which library\? c\n\x1b\[\?25h$/,
    'the answer stays, the cursor shows',
  )
})

test('select starts on the initial choice; Ctrl+C and Escape cancel with the terminal put back', async () => {
  const enter = terminal()
  const initial = select(enter.input, enter.output, {
    question: 'Q',
    choices: ['a', 'b'],
    initial: 1,
  })
  enter.press('\r')
  assert.equal(await initial, 'b')
  for (const key of ['\x03', '\x1b\x1b']) {
    const t = terminal()
    const cancelled = select(t.input, t.output, { question: 'Q', choices: ['a', 'b'] })
    t.press(key)
    assert.equal(await cancelled, null)
    assert.deepEqual(t.modes, [true, false])
    assert.match(t.screen(), /\? Q \(cancelled\)\n\x1b\[\?25h$/)
  }
})

test('a long list shows a window of ten around the highlighted choice', () => {
  const choices = Array.from({ length: 26 }, (_, index) => `c${index}`)
  assert.deepEqual(selectLines('Q', choices, 0).slice(1, 3), ['❯ c0', '  c1'])
  assert.equal(selectLines('Q', choices, 0).length, 11)
  assert.deepEqual(selectLines('Q', choices, 12).slice(1, 2), ['  c7'])
  assert.deepEqual(selectLines('Q', choices, 25).slice(-1), ['❯ c25'])
})
