import { test } from 'node:test'
import assert from 'node:assert/strict'
import { modeScriptSource } from '../../../src/runtime/mode-script-source.ts'
import { MODE_ATTRIBUTES } from '../../../src/runtime/mode-attributes.gen.ts'
import { installBrowser } from '../../helpers/browser.ts'

test("the script sets data-mantine-color-scheme before hydration (Mantine's manifest)", () => {
  assert.ok(MODE_ATTRIBUTES.includes('data-mantine-color-scheme'))
  assert.match(
    modeScriptSource(MODE_ATTRIBUTES),
    /r\.setAttribute\("data-mantine-color-scheme",m\)/,
  )
})

test('the script always sets data-mode, the light or dark class and color-scheme', () => {
  const src = modeScriptSource([])
  for (const part of ['r.dataset.mode=m', 'r.style.colorScheme=m']) {
    assert.ok(src.includes(part), part)
  }
  assert.ok(!src.includes('setAttribute'))
})

const runScript = (source: string) => new Function(source)()

test('the script falls back to the default mode, but a stored choice wins', async t => {
  const b = installBrowser({ dark: true })
  t.after(b.restore)
  runScript(modeScriptSource([], 'light'))
  assert.equal(b.html.dataset.mode, 'light')
  assert.deepEqual([...b.classes], ['light'])
  b.store.set('tw-fuse-mode', 'system')
  runScript(modeScriptSource([], 'light'))
  assert.equal(b.html.dataset.mode, 'dark')
  assert.deepEqual([...b.classes], ['dark'])
  runScript(modeScriptSource([]))
  b.store.delete('tw-fuse-mode')
  runScript(modeScriptSource([]))
  assert.equal(b.html.dataset.mode, 'dark', 'system by default')
})
