import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseTailwindTheme } from '../../../../src/core/palettes.ts'
import { readTokens } from '../../../../src/core/tokens.ts'
import { translateAntd } from '../../../../src/adapters/antd/translate.ts'
import type { ThemeInput } from '../../../../src/types.ts'

const tailwind = parseTailwindTheme(
  readFileSync(new URL('../../../fixtures/tailwind-theme.css', import.meta.url), 'utf8'),
)
const antdOf = (theme: ThemeInput) => {
  const { tokens } = readTokens({ theme, tailwind })
  assert.ok(tokens)
  return translateAntd(tokens)
}

test('default theme: the values of Appendix A.2', () => {
  const { light, dark } = antdOf({})
  assert.equal(light.colorPrimary, '#155dfc')
  assert.equal(light.colorPrimaryBorder, '#155dfc') // ring: antd draws focus with it
  assert.equal(light.colorPrimaryBg, '#eff6ff')
  assert.equal(light.colorBorder, '#6a7282') // input
  assert.equal(light.colorSplit, '#e5e7eb') // border
  assert.equal(light.colorTextSecondary, '#4a5565') // mutedForeground
  assert.equal(light.colorBgContainerDisabled, '#f3f4f6') // muted
  assert.equal(light.colorError, '#e7000b')
  assert.equal(dark.colorTextLightSolid, '#162456') // primary.foreground
  assert.equal(dark.colorPrimaryHover, '#8ec5ff')
  assert.equal(dark.colorBgLayout, '#030712')
  for (const mode of [light, dark]) {
    assert.equal(mode.zIndexPopupBase, 1400)
    assert.equal(mode.borderRadius, 6)
    assert.equal(mode.borderRadiusSM, 4)
    assert.equal(mode.borderRadiusLG, 8)
    assert.equal(mode.lineWidthFocus, 2)
  }
})

test("success / warning / info colours fill antd's own slots", () => {
  const { light } = antdOf({ colors: { success: 'emerald' } })
  assert.equal(light.colorSuccess, tailwind.palettes.emerald['700'])
})

test('a colour antd has no slot for changes nothing', () => {
  assert.deepEqual(
    Object.keys(antdOf({ colors: { brand2: 'pink' } }).light).sort(),
    Object.keys(antdOf({}).light).sort(),
  )
})
