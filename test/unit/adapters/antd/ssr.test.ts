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
const theme = translateAntd(tokens!)
const css = await antdSsrCss(theme, root)
const between = (text: string, start: string, end: string) =>
  text.slice(text.indexOf(start), end ? text.indexOf(end) : undefined)
const lightGlobals = between(css, ':root {', ':root[data-mode=dark] {')
const darkGlobals = between(css, ':root[data-mode=dark] {', "/* antd's component variables")
const components = between(css, "/* antd's component variables", '')

test('prebuilt antd token variables: light in :root, the differences in dark', () => {
  assert.match(lightGlobals, /--ant-color-primary: #155dfc;/)
  assert.match(lightGlobals, /--ant-border-radius: 6px;/) // a number with a unit
  assert.match(darkGlobals, /--ant-color-primary: #51a2ff;/)
  assert.doesNotMatch(darkGlobals, /--ant-border-radius:/) // the same in both modes: only in :root
  assert.match(
    css,
    new RegExp(`antd ${createRequire(import.meta.url)('antd/package.json').version}:`),
  )
})

test('only the variables antd reads are written', () => {
  const count = (lightGlobals.match(/--ant-/g) ?? []).length
  assert.ok(count > 150 && count < 350, `${count} variables`)
  assert.doesNotMatch(lightGlobals, /--ant-color-primary-text-active:/) // a token no style reads
})

test('dark component variables, outside every layer, for the fixed css-var key', () => {
  assert.ok(css.indexOf(components) > css.lastIndexOf('}\n}'), 'after the @layer block')
  assert.match(
    components,
    /:root\[data-mode=dark\] \.fuse\.ant-segmented \{[^}]*--ant-segmented-track-bg: #292524;/,
  )
  assert.match(
    components,
    /:root\[data-mode=dark\] \.fuse\.ant-table-css-var \{[^}]*--ant-table-header-bg:/,
  )
  // the always-dark menu keeps white text in dark mode
  assert.doesNotMatch(components, /\.ant-menu-css-var \{[^}]*--ant-menu-dark-item-color:/)
})

test('the dark variables also hold while antd hydrates with its light ones, outside every layer', () => {
  const selector = ':root[data-mode=dark][data-antd-hydrating] .fuse {'
  assert.ok(css.indexOf(selector) > css.lastIndexOf('}\n}'), 'after the @layer block')
  const declared = (text: string) => text.match(/--ant-[\w-]+: [^;]+;/g)
  const dark = between(css, ':root[data-mode=dark] {', '/* antd hydrates')
  const hydrating = between(css, selector, "/* antd's component variables")
  assert.deepEqual(declared(hydrating), declared(dark))
})

test('extensions reach the prebuilt CSS, with the same precedence as the provider', async () => {
  const withLink = await antdSsrCss(theme, root, { token: { colorLink: '#ff00ff' } })
  assert.match(withLink, /--ant-color-link: #ff00ff;/)
})

test("the unitless / ignore lists match antd's own", () => {
  // antd's CommonJS build: its ES modules import each other without file extensions
  const antd = createRequire(import.meta.url)('antd/lib/theme/useToken')
  assert.deepEqual([...UNITLESS].sort(), Object.keys(antd.unitless).sort())
  assert.deepEqual([...IGNORE].sort(), Object.keys(antd.ignore).sort())
})
