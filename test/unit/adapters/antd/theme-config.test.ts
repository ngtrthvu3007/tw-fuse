import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import type { ThemeConfig } from 'antd'
import { parseTailwindTheme } from '../../../../src/core/palettes.ts'
import { readTokens } from '../../../../src/core/tokens.ts'
import { antdThemeConfig } from '../../../../src/adapters/antd/theme-config.ts'
import { translateAntd } from '../../../../src/adapters/antd/translate.ts'

// antd's CommonJS build: its ES modules import each other without file extensions
const antd: typeof import('antd') = createRequire(import.meta.url)('antd')
const tailwind = parseTailwindTheme(
  readFileSync(new URL('../../../fixtures/tailwind-theme.css', import.meta.url), 'utf8'),
)
const { tokens } = readTokens({ theme: {}, tailwind })
const ours = translateAntd(tokens!)
const seed = antd.theme.defaultSeed
const derived = { seed, map: antd.theme.defaultAlgorithm(seed) }
const base = { base: antd.theme.darkAlgorithm, ...derived }
const designOf = (config: ThemeConfig) => antd.theme.getDesignToken(config)

// what antd does for a nested ConfigProvider: tokens merged, algorithm inherited
const nested = (parent: ThemeConfig, token: ThemeConfig['token']): ThemeConfig => ({
  ...parent,
  token: { ...parent.token, ...token },
})

test("every tw-fuse token holds after antd's algorithms and alias step, in both modes", () => {
  for (const [mode, algorithm] of [
    ['light', antd.theme.defaultAlgorithm],
    ['dark', antd.theme.darkAlgorithm],
  ] as const) {
    const config = antdThemeConfig(ours[mode], undefined, { base: algorithm, ...derived })
    const design = new Map(Object.entries(designOf(config)))
    for (const [key, value] of Object.entries(ours[mode].token)) {
      assert.equal(design.get(key), value, `${mode} ${key}`)
    }
  }
})

test('extensions.antd.token wins, also for a token tw-fuse sets', () => {
  const extensions = { token: { colorBorder: '#ff0000', controlHeight: 40 } }
  const design = designOf(antdThemeConfig(ours.light, extensions, base))
  assert.equal(design.colorBorder, '#ff0000')
  assert.equal(design.controlHeight, 40)
})

test('a nested ConfigProvider wins in its subtree, with what antd derives from it', () => {
  const parent = antdThemeConfig(ours.light, undefined, {
    base: antd.theme.defaultAlgorithm,
    ...derived,
  })
  const design = designOf(nested(parent, { colorPrimary: '#00b96b', borderRadius: 2 }))
  assert.equal(design.colorPrimary, '#00b96b')
  assert.notEqual(design.colorPrimaryHover, ours.light.token.colorPrimaryHover)
  assert.equal(design.borderRadius, 2)
  assert.notEqual(design.borderRadiusLG, ours.light.token.borderRadiusLG)
  assert.equal(design.colorBgLayout, ours.light.token.colorBgLayout) // untouched tokens stay ours
})

test('component tokens: ours first, extensions win per key; the css variable key is fixed', () => {
  const extensions = {
    components: { Menu: { darkItemBg: '#000000', colorTextLightSolid: '#eeeeee' } },
    cssVar: { prefix: 'app' },
  }
  const config = antdThemeConfig(ours.dark, extensions, base)
  assert.deepEqual(config.components?.Menu, {
    ...ours.dark.components.Menu,
    colorTextLightSolid: '#eeeeee',
    darkItemBg: '#000000',
  })
  assert.equal(config.components?.Tooltip?.colorTextLightSolid, '#ffffff')
  assert.deepEqual(config.cssVar, { key: 'fuse', prefix: 'app' })
})

test('a token set closer to the component drops ours for what antd derives from it, not for its namesakes', () => {
  const extensions = { token: { colorBorder: '#ff0000' } }
  const design = designOf(antdThemeConfig(ours.light, extensions, base))
  assert.equal(design.colorBorder, '#ff0000')
  assert.equal(design.colorBorderSecondary, ours.light.token.colorBorderSecondary)
})
