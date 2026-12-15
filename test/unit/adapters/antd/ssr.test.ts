import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { parseTailwindTheme } from '../../../../src/core/palettes.ts'
import { readTokens } from '../../../../src/core/tokens.ts'
import { IGNORE, UNITLESS, antdSsrCss } from '../../../../src/adapters/antd/ssr.ts'
import { translateAntd } from '../../../../src/adapters/antd/translate.ts'

const root = fileURLToPath(new URL('../../../../', import.meta.url))
const tailwind = parseTailwindTheme(
  readFileSync(new URL('../../../fixtures/tailwind-theme.css', import.meta.url), 'utf8'),
)
const { tokens } = readTokens({ theme: {}, tailwind })

test('prebuilt antd token variables: full set in light, the differences in dark', async () => {
  assert.ok(tokens)
  const css = await antdSsrCss(translateAntd(tokens), root)
  const light = css.slice(css.indexOf(':root {'), css.indexOf(':root[data-mode=dark]'))
  const dark = css.slice(css.indexOf(':root[data-mode=dark]'))
  assert.match(light, /--ant-color-primary: #155dfc;/)
  assert.match(light, /--ant-border-radius: 6px;/) // a number with a unit
  assert.match(light, /--ant-z-index-popup-base: 1400;/) // unitless
  assert.match(dark, /--ant-color-primary: #51a2ff;/)
  assert.doesNotMatch(dark, /--ant-border-radius:/) // the same in both modes, so only in :root
  assert.ok((light.match(/--ant-/g) ?? []).length > 300)
})

test("the unitless / ignore lists match antd's own", () => {
  // antd's CommonJS build: its ESM files import each other without extensions, which Node does not resolve
  const antd = createRequire(import.meta.url)('antd/lib/theme/useToken')
  assert.deepEqual([...UNITLESS].sort(), Object.keys(antd.unitless).sort())
  assert.deepEqual([...IGNORE].sort(), Object.keys(antd.ignore).sort())
})
