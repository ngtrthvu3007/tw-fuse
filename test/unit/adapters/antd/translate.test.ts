import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { contrast } from '../../../../src/core/contrast.ts'
import { parseTailwindTheme } from '../../../../src/core/palettes.ts'
import { readTokens } from '../../../../src/core/tokens.ts'
import { checkAntdExtensions, translateAntd } from '../../../../src/adapters/antd/translate.ts'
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
  assert.equal(light.token.colorPrimary, '#155dfc')
  assert.equal(light.token.colorPrimaryBorder, '#155dfc') // ring: antd draws focus with it
  assert.equal(light.token.colorPrimaryBg, '#eff6ff')
  assert.equal(light.token.colorBorder, '#79716b') // input
  assert.equal(light.token.colorSplit, '#e7e5e4') // border
  assert.equal(light.token.colorTextSecondary, '#57534d') // mutedForeground
  assert.equal(light.token.colorBgContainerDisabled, '#f5f5f4') // muted
  assert.equal(light.token.controlItemBgActiveDisabled, '#f5f5f4')
  assert.equal(light.token.colorError, '#c10007')
  assert.equal(dark.token.colorTextLightSolid, '#162456') // primary.foreground
  assert.equal(dark.token.colorPrimaryHover, '#8ec5ff')
  assert.equal(dark.token.colorBgLayout, '#0c0a09')
  for (const mode of [light, dark]) {
    assert.equal(mode.token.zIndexPopupBase, 1400)
    assert.equal(mode.token.borderRadius, 6)
    assert.equal(mode.token.borderRadiusSM, 4)
    assert.equal(mode.token.borderRadiusLG, 8)
    assert.equal(mode.token.lineWidthFocus, 2)
  }
})

test('a status colour fills its fill, hover, active and tint slots, like Tailwind', () => {
  const { light } = antdOf({ colors: { success: 'emerald' } })
  assert.equal(light.token.colorSuccess, tailwind.palettes.emerald['700'])
  assert.equal(light.token.colorSuccessBg, tailwind.palettes.emerald['50']) // bg-success-subtle
  assert.equal(light.token.colorSuccessHover, tailwind.palettes.emerald['800'])
  assert.equal(light.token.colorErrorBg, tailwind.palettes.red['50'])
})

test('links follow primary; placeholders and descriptions use the muted text', () => {
  const { light } = antdOf({ primary: 'violet' })
  assert.equal(light.token.colorLink, light.token.colorPrimary)
  assert.equal(light.token.colorLinkHover, light.token.colorPrimaryHover)
  assert.equal(light.token.colorTextPlaceholder, light.token.colorTextSecondary)
  assert.equal(light.token.colorTextDescription, light.token.colorTextSecondary)
})

test('text on surfaces that stay dark is white in both modes; on the danger fill it is readable', () => {
  for (const mode of Object.values(antdOf({}))) {
    for (const name of ['Tooltip', 'Avatar', 'Layout', 'Menu', 'Image', 'Upload', 'Spin']) {
      assert.equal(mode.components[name].colorTextLightSolid, '#ffffff', name)
    }
    // the Avatar fill is antd's placeholder colour: dark enough for its white text
    const avatar = mode.components.Avatar
    assert.ok(contrast('#ffffff', avatar.colorTextPlaceholder as string) >= 4.5)
    const onDanger = mode.components.Badge.colorTextLightSolid as string
    assert.ok(contrast(onDanger, mode.token.colorError as string) >= 4.5)
    assert.equal(mode.components.Button.dangerColor, onDanger)
  }
})

test('a selected item of a dark Menu is readable on its primary or danger fill', () => {
  for (const { token, components } of Object.values(antdOf({}))) {
    const { darkItemSelectedColor, darkDangerItemSelectedColor } = components.Menu
    assert.ok(contrast(darkItemSelectedColor as string, token.colorPrimary as string) >= 4.5)
    assert.ok(contrast(darkDangerItemSelectedColor as string, token.colorError as string) >= 4.5)
  }
})

test('the Segmented track is the muted colour, not the page background', () => {
  const { light, dark } = antdOf({})
  assert.equal(light.components.Segmented.trackBg, light.token.colorBgContainerDisabled)
  assert.notEqual(dark.components.Segmented.trackBg, dark.token.colorBgLayout)
})

test('a colour antd has no slot for changes nothing', () => {
  assert.deepEqual(
    Object.keys(antdOf({ colors: { brand2: 'pink' } }).light.token).sort(),
    Object.keys(antdOf({}).light.token).sort(),
  )
})

test('extensions.antd.token on a token tw-fuse sets is a warning naming the override', () => {
  const { tokens } = readTokens({ theme: {}, tailwind })
  const issues = checkAntdExtensions(tokens!, {
    token: { colorBorder: '#ff0000', controlHeight: 40, colorBgMask: '#000' },
  })
  assert.deepEqual(
    issues.map(issue => [issue.level, issue.path]),
    [['warning', 'extensions.antd.token.colorBorder']],
  )
  assert.match(issues[0].message, /theme\.override\.<mode>\.input changes both/)
  assert.deepEqual(checkAntdExtensions(tokens!, undefined), [])
  assert.match(
    checkAntdExtensions(tokens!, { token: { fontFamily: 'x' } })[0].message,
    /Tailwind's classes do not; set it in theme$/,
  )
})

test('the override named for a token is the one that changes it, when two have the same colour', () => {
  const { tokens } = readTokens({ theme: {}, tailwind })
  const messageFor = (key: string) =>
    checkAntdExtensions(tokens!, { token: { [key]: '#ff00ff' } })[0].message
  assert.equal(tokens!.color.light.neutral.ring, tokens!.color.light.sets.primary.DEFAULT)
  assert.match(messageFor('colorLink'), /override\.<mode>\.primary\.DEFAULT changes both/)
  assert.match(messageFor('colorPrimaryBorder'), /override\.<mode>\.ring changes both/)
})

test('a large radius does not round a checkbox into a circle', () => {
  const { light } = antdOf({ radius: 16 })
  assert.equal(light.token.borderRadiusSM, 12)
  assert.equal(light.components.Checkbox.borderRadiusSM, 4)
  assert.equal(light.components.Tree.borderRadiusSM, 4)
  assert.equal(antdOf({ radius: { sm: 2 } }).light.components.Checkbox.borderRadiusSM, 2)
})

test("without an info colour, antd's info follows primary: Progress and Tag take the brand colour", () => {
  const { light } = antdOf({ primary: 'violet' })
  assert.equal(light.token.colorInfo, light.token.colorPrimary)
  const own = antdOf({ primary: 'violet', colors: { info: 'sky' } }).light
  assert.equal(own.token.colorInfo, tailwind.palettes.sky['700'])
})

test('a plain Progress, a processing Tag and Badge follow primary, with an info colour too', () => {
  for (const { token, components } of Object.values(antdOf({ colors: { info: 'sky' } }))) {
    assert.notEqual(token.colorInfo, token.colorPrimary)
    assert.equal(components.Progress.defaultColor, token.colorPrimary)
    assert.equal(components.Progress.colorWhite, token.colorTextLightSolid)
    assert.equal(components.Tag.colorInfo, token.colorPrimary)
    assert.equal(components.Tag.colorInfoBg, token.colorPrimaryBg)
    assert.equal(components.Badge.colorInfo, token.colorPrimary)
  }
})

test('buttons are flat', () => {
  const { Button } = antdOf({}).light.components
  assert.deepEqual(
    [Button.defaultShadow, Button.primaryShadow, Button.dangerShadow],
    ['none', 'none', 'none'],
  )
})

test('a Switch that is off has a track its text is readable on', () => {
  for (const { token, components } of Object.values(antdOf({}))) {
    const track = components.Switch.colorTextQuaternary as string
    assert.ok(contrast(token.colorTextLightSolid as string, track) >= 4.5)
    assert.ok(contrast(token.colorBgLayout as string, track) >= 3)
  }
})

test('a danger item of a dark Menu is readable on the menu in both modes', () => {
  for (const { components } of Object.values(antdOf({}))) {
    assert.ok(contrast(components.Menu.darkDangerItemColor as string, '#001529') >= 4.5)
    assert.ok(contrast(components.Menu.darkItemDisabledColor as string, '#001529') >= 3)
  }
})

test('a pressed or hovered danger or primary button keeps its text readable', () => {
  for (const { token, components } of Object.values(antdOf({}))) {
    for (const tint of ['colorErrorBgHover', 'colorErrorBgFilledHover', 'colorErrorBgActive']) {
      assert.ok(contrast(token.colorError as string, token[tint] as string) >= 4.5, tint)
    }

    const pressed = components.Button.colorPrimaryBorder as string
    assert.ok(contrast(token.colorPrimaryActive as string, pressed) >= 4.5)
    assert.equal(token.colorErrorBorderHover, token.colorErrorHover)
  }
})

test('theme.motion sets motionDurationMid and motionEaseInOut; without it antd keeps its own', () => {
  assert.equal(antdOf({}).light.token.motionDurationMid, undefined)
  const { token } = antdOf({ motion: { duration: 300, easing: 'linear' } }).dark
  assert.equal(token.motionDurationMid, '300ms')
  assert.equal(token.motionEaseInOut, 'linear')
})

test('the hover tints follow subtle, overridden or not, and differ from it in both modes', () => {
  const subtle = '#e8e8e6'
  const override = { light: { primary: { subtle }, danger: { subtle } } }
  const custom = antdOf({ primary: '#55657a', override }).light.token
  const darker = (one: unknown, other: unknown) =>
    contrast(one as string, '#ffffff') > contrast(other as string, '#ffffff')
  for (const slot of ['colorPrimaryBg', 'colorErrorBg']) {
    assert.equal(custom[slot], subtle)
    assert.ok(darker(custom[`${slot}Hover`], subtle), slot)
  }

  // #55657a is 4.502:1 on it: no room for a stronger tint, so hover stays on subtle
  const tight = antdOf({
    primary: '#55657a',
    override: { light: { primary: { subtle: '#e0e0de' } } },
  }).light.token
  assert.equal(tight.colorPrimaryBgHover, '#e0e0de')

  for (const primary of Object.keys(tailwind.palettes)) {
    for (const { token } of Object.values(antdOf({ primary }))) {
      assert.notEqual(token.colorPrimaryBgHover, token.colorPrimaryBg, primary)
      for (const tint of ['colorErrorBgHover', 'colorErrorBgFilledHover', 'colorErrorBgActive']) {
        assert.notEqual(token[tint], token.colorErrorBg, tint)
      }
    }
  }
})

test('an extension on a hover tint is told which theme name changes it', () => {
  const { tokens } = readTokens({ theme: { primary: '#55657a' }, tailwind })
  const issues = checkAntdExtensions(tokens!, { token: { colorPrimaryBgHover: '#d0d0ce' } })
  assert.match(issues[0].message, /theme\.override\.<mode>\.primary\.subtle changes both/)
})
