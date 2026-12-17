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
  assert.deepEqual([...b.classes], ['dark'])
  assert.equal(b.html.style.colorScheme, 'dark')
  assert.equal(b.store.get('tw-fuse-mode'), 'dark')
  assert.deepEqual(seen, ['dark'])
  unsubscribe()
  store.setMode('light')
  assert.deepEqual(seen, ['dark'])
  assert.deepEqual([...b.classes], ['light'], 'Chakra reads _light styles from this class')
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
  const unsubscribeOther = store.subscribeMode(() => {
    calls++
  })
  assert.equal(b.observers.length, 1, 'one observer serves every subscriber')
  b.observers[0].callback()
  assert.equal(calls, 2)
  unsubscribe()
  assert.ok(!b.observers[0].disconnected)
  unsubscribeOther()
  assert.ok(b.observers[0].disconnected)
})

test('defaultMode light: no stored choice gives light on a dark OS, and an OS change does not flip it', async t => {
  const b = installBrowser({ dark: true })
  t.after(b.restore)
  store.initMode()
  store.setDefaultMode('light')
  assert.equal(store.getChoice(), 'light')
  assert.equal(b.html.dataset.mode, 'light')
  b.osDark(false)
  b.osDark(true)
  assert.equal(store.readMode(), 'light')
  assert.equal(b.store.get('tw-fuse-mode'), undefined, 'the default is not written as a choice')
})

test('defaultMode: a stored choice wins, and a stored system still follows the OS', async t => {
  const b = installBrowser({ stored: 'system', dark: true })
  t.after(b.restore)
  store.initMode()
  store.setDefaultMode('light')
  assert.equal(store.getChoice(), 'system')
  assert.equal(store.readMode(), 'dark')
})

test('a mode chosen in another tab is applied here and told to the listeners', async t => {
  const b = installBrowser()
  t.after(b.restore)
  store.setDefaultMode('system') // the default is module state: reset what an earlier test set
  store.initMode()
  const seen: string[] = []
  const unsubscribe = store.subscribeChoice(() => seen.push(store.getChoice()))
  t.after(unsubscribe)
  b.otherTab('dark')
  assert.equal(store.readMode(), 'dark')
  b.otherTab(null) // cleared there: back to the default
  assert.equal(store.getChoice(), 'system')
  assert.deepEqual(seen, ['dark', 'system'])
})

test('transitions are off while the mode switches, and back two frames later', async t => {
  const b = installBrowser()
  t.after(b.restore)
  store.initMode()
  store.setMode('dark')
  assert.equal(b.styles.length, 1)
  assert.match(b.styles[0].textContent, /transition:\s*none\s*!important/)
  assert.ok(!b.styles[0].removed)
  b.flushFrames()
  assert.ok(b.styles[0].removed)
})

test('on the server (no document), the mode reads light', () => {
  assert.equal(store.readMode(), 'light')
})

test('without requestAnimationFrame (jsdom), setMode switches without touching transitions', async t => {
  const b = installBrowser()
  t.after(b.restore)
  const saved = globalThis.requestAnimationFrame
  Reflect.deleteProperty(globalThis, 'requestAnimationFrame')
  t.after(() => Object.assign(globalThis, { requestAnimationFrame: saved }))
  store.initMode()
  store.setMode('dark')
  assert.equal(store.readMode(), 'dark')
  assert.equal(b.styles.length, 0)
})

test("the transition-off style carries ModeScript's nonce", async t => {
  const b = installBrowser({ nonce: 'abc123' })
  t.after(b.restore)
  store.initMode()
  store.setMode('dark')
  assert.equal(b.styles[0].nonce, 'abc123')
})
