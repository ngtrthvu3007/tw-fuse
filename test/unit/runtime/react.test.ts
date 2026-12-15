// jsdom (Vitest / Jest) has a document but no matchMedia: importing the hooks must not throw there.
import { test } from 'node:test'
import assert from 'node:assert/strict'

test('imports without matchMedia and falls back to light', async () => {
  const html = {
    dataset: {} as Record<string, string>,
    setAttribute() {},
    classList: { toggle() {} },
    style: {},
  }
  Object.assign(globalThis, { document: { documentElement: html } })
  await import('../../../src/runtime/react.ts')
  assert.equal(html.dataset.mode, 'light')
})
