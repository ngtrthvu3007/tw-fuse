import { test } from 'node:test'
import assert from 'node:assert/strict'
import { main } from '../../../src/cli/index.ts'
import { ALL_LIBRARIES, fakeContext } from '../../helpers/fake-context.ts'

const recorder = () => {
  const fake = fakeContext({ io: { isTTY: false } })
  return { io: fake.ctx, text: fake.text }
}

test('--help lists both commands and the flags', async () => {
  const r = recorder()
  assert.equal(await main(['--help'], r.io), 0)
  for (const word of [
    'init',
    'generate',
    '--library',
    '--primary',
    '--watch',
    '--yes',
    '--no-install',
  ]) {
    assert.ok(r.text().includes(word), word)
  }
})

test('an unknown command or flag exits 1 with the help', async () => {
  const unknown = recorder()
  assert.equal(await main(['deploy'], unknown.io), 1)
  assert.match(unknown.text(), /unknown command/)
  assert.match(unknown.text(), /tw-fuse generate \[--watch\]/)
  const flag = recorder()
  assert.equal(await main(['generate', '--colour'], flag.io), 1)
})

test("help lists the registry's libraries", async () => {
  const fake = fakeContext()
  const ctx = { ...fake.ctx, adapters: { x: fake.ctx.adapters.antd, y: fake.ctx.adapters.mui } }
  assert.equal(await main(['--help'], ctx), 0)
  assert.match(fake.text(), /--library <x\|y>/)
})

test('generate and generate --watch run in the current folder; Ctrl+C stops the watch', async () => {
  const antd = { antd: '6.0.0', '@ant-design/cssinjs': '2.0.0' }
  const once = fakeContext({ dir: process.cwd(), config: { library: 'antd' }, packages: antd })
  assert.equal(await main(['generate'], once.ctx), 0)
  const watched = fakeContext({ dir: process.cwd(), config: { library: 'antd' } })
  const done = main(['generate', '--watch'], watched.ctx)
  while (!watched.text().includes('watching')) {
    await new Promise(r => setTimeout(r, 10))
  }
  process.emit('SIGINT')
  assert.equal(await done, 0)
})

test('init runs in the current folder with the flags', async () => {
  const css = `${process.cwd()}/styles/main.css`
  const fake = fakeContext({ dir: process.cwd(), files: { [css]: '@import "tailwindcss";\n' } })
  const argv = ['init', '--library', 'mui', '--primary', 'teal', '--css', 'styles/main.css']
  assert.equal(await main(argv, fake.ctx), 0)
  assert.match(fake.text(), /library: 'mui' · primary: 'teal'/)
  assert.match(fake.files.get(css)!, /tw-fuse\.css/)
})

test('generate --check writes nothing and exits 1 until the files match', async () => {
  const antd = { antd: '6.0.0', '@ant-design/cssinjs': '2.0.0' }
  const fake = fakeContext({ dir: process.cwd(), config: { library: 'antd' }, packages: antd })
  assert.equal(await main(['generate', '--check'], fake.ctx), 1)
  assert.match(fake.text(), /tw-fuse\/theme\.ts is out of date: run npx tw-fuse generate/)
  assert.equal(fake.files.get(`${process.cwd()}/tw-fuse/theme.ts`), undefined)
  assert.equal(await main(['generate'], fake.ctx), 0)
  assert.equal(await main(['generate', '--check'], fake.ctx), 0)
  assert.match(fake.text(), /the generated files match the config/)
})

test('--check and --watch together are refused: one writes nothing, the other on every save', async () => {
  const p = fakeContext({ config: { library: 'antd' }, packages: ALL_LIBRARIES })
  assert.equal(await main(['generate', '--check', '--watch'], p.ctx), 1)
  assert.match(p.text(), /--check .*--watch/)
  assert.equal(p.files.get('/app/tw-fuse/theme.ts'), undefined)
})
