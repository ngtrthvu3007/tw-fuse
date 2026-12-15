import { test } from 'node:test'
import assert from 'node:assert/strict'
import { modeScriptSource } from '../../../src/runtime/mode-script-source.ts'
import { MODE_ATTRIBUTES } from '../../../src/runtime/mode-attributes.gen.ts'

test("the script sets data-mantine-color-scheme before hydration (Mantine's manifest)", () => {
  assert.ok(MODE_ATTRIBUTES.includes('data-mantine-color-scheme'))
  assert.match(
    modeScriptSource(MODE_ATTRIBUTES),
    /r\.setAttribute\("data-mantine-color-scheme",m\)/,
  )
})

test('the script always sets data-mode, the dark class and color-scheme', () => {
  const src = modeScriptSource([])
  for (const part of [
    'r.dataset.mode=m',
    "r.classList.toggle('dark',m==='dark')",
    'r.style.colorScheme=m',
  ]) {
    assert.ok(src.includes(part), part)
  }
  assert.ok(!src.includes('setAttribute'))
})
