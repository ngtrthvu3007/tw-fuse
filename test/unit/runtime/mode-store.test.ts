import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as store from '../../../src/runtime/mode-store.ts'
import { installBrowser } from '../../helpers/browser.ts'

test('without ModeScript, the mode is set at import from the OS', async t => {
  const b = installBrowser({ dark: true })
  t.after(b.restore)
  store.initMode()
  assert.equal(b.html.dataset.mode, 'dark')
})

test('without ModeScript, a stored choice wins over the OS at import', async t => {
  const b = installBrowser({ stored: 'light', dark: true })
  t.after(b.restore)
  store.initMode()
  assert.equal(b.html.dataset.mode, 'light')
})

test('a mode already set by ModeScript is kept at import', async t => {
  const b = installBrowser({ mode: 'dark', dark: false })
  t.after(b.restore)
  store.initMode()
  assert.equal(b.html.dataset.mode, 'dark')
})

test('setMode writes data-mode, every manifest attribute, the dark class and color-scheme, and remembers the choice', async t => {
  const b = installBrowser()
  t.after(b.restore)
  store.initMode()
  const seen: string[] = []
  const unsubscribe = store.subscribeChoice(() => seen.push(store.getChoice()))
  store.setMode('dark')
  assert.equal(b.html.dataset.mode, 'dark')
  assert.equal(b.attrs['data-mantine-color-scheme'], 'dark')
  assert.ok(b.classes.has('dark'))
  assert.equal(b.html.style.colorScheme, 'dark')
  assert.equal(b.store.get('tw-fuse-mode'), 'dark')
  assert.deepEqual(seen, ['dark'])
  unsubscribe()
  store.setMode('light')
  assert.deepEqual(seen, ['dark'])
  assert.ok(!b.classes.has('dark'))
  assert.equal(store.readMode(), 'light')
})

test('system follows the OS while chosen, and stops once a mode is picked', async t => {
  const b = installBrowser({ dark: false })
  t.after(b.restore)
  store.initMode()
  store.setMode('system')
  b.osDark(true)
  assert.equal(store.readMode(), 'dark')
  store.setMode('light')
  b.osDark(false)
  b.osDark(true)
  assert.equal(store.readMode(), 'light')
})

test('blocked storage: the mode still switches, it is just not remembered', async t => {
  const b = installBrowser({ storageThrows: true })
  t.after(b.restore)
  store.initMode()
  assert.equal(store.getChoice(), 'system')
  store.setMode('dark')
  assert.equal(store.readMode(), 'dark')
})

test('subscribeMode observes data-mode and disconnects on unsubscribe', async t => {
  const b = installBrowser()
  t.after(b.restore)
  store.initMode()
  let calls = 0
  const unsubscribe = store.subscribeMode(() => {
    calls++
  })
  b.observers[0].callback()
  assert.equal(calls, 1)
  unsubscribe()
  assert.ok(b.observers[0].disconnected)
})

test('on the server (no document), the mode reads light', () => {
  assert.equal(store.readMode(), 'light')
})
