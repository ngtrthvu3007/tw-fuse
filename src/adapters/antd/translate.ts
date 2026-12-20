import { contrast } from '../../core/contrast.ts'
import { checkboxRadius } from '../../core/tokens.ts'
import { strongTint, WHITE } from '../../core/pick.ts'
import type { ColorSet, Issue, Mode, ResolvedTokens } from '../../types.ts'
import { ownedWarnings } from '../owned.ts'
import type { AntdTheme } from './theme-config.ts'

// antd's own slots for status colours; other colour names only reach Tailwind and the hooks
const STATUS_SLOTS = {
  danger: 'colorError',
  success: 'colorSuccess',
  warning: 'colorWarning',
  info: 'colorInfo',
} as const

// Dark in both modes, so white colorTextLightSolid: the global one is primary's foreground
const ALWAYS_DARK_SURFACES = ['Tooltip', 'Layout', 'Image', 'Upload', 'Spin', 'BackTop']
// they draw a checkbox from their own tokens
const CHECKBOX_OWNERS = ['Checkbox', 'Tree', 'TreeSelect', 'Cascader']
const NONE = 'none'

const HOVER_STEPS = {
  light: { background: '100', border: '300' },
  dark: { background: '900', border: '700' },
} as const

type ModeColors = ResolvedTokens['color'][Mode]

function sharedTokens(tokens: ResolvedTokens) {
  return {
    borderRadius: tokens.radius.md,
    borderRadiusSM: tokens.radius.sm,
    borderRadiusLG: tokens.radius.lg,
    lineWidthFocus: tokens.focus.width,
    fontFamily: tokens.font.sans,
    // antd has one base: Modal = base, popups = base + 50, tooltip = base + 70
    zIndexPopupBase: tokens.z.modal,
    ...(tokens.motion && {
      motionDurationMid: `${tokens.motion.duration}ms`,
      motionEaseInOut: tokens.motion.easing,
    }),
  }
}

// colorPrimaryBorder is the ring: antd draws its focus outline with it
function primarySlots(tokens: ResolvedTokens, mode: Mode) {
  const { neutral, sets } = tokens.color[mode]
  const primary = sets.primary
  const scale = tokens.palettes[tokens.palette.primary]

  return {
    colorPrimaryBg: primary.subtle,
    colorPrimaryBgHover: hoverTint(tokens, mode, 'primary'),
    colorPrimaryBorder: neutral.ring,
    colorPrimaryBorderHover: scale[HOVER_STEPS[mode].border],
    colorPrimaryHover: primary.hover,
    colorPrimary: primary.DEFAULT,
    colorPrimaryActive: primary.active,
    colorPrimaryTextHover: primary.hover,
    colorPrimaryText: primary.DEFAULT,
    colorPrimaryTextActive: primary.active,
  }
}

function neutralSlots(neutral: ModeColors['neutral']) {
  return {
    colorBgLayout: neutral.background,
    colorBgContainer: neutral.surface,
    colorBgElevated: neutral.surface,
    colorText: neutral.foreground,
    colorTextSecondary: neutral.mutedForeground,
    colorBorder: neutral.input,
    colorBorderSecondary: neutral.border,
    colorSplit: neutral.border,
    colorBgContainerDisabled: neutral.muted,
    // the current page of a disabled Pagination, a checked disabled radio button
    controlItemBgActiveDisabled: neutral.muted,
    colorTextDisabled: neutral.disabledForeground,
    colorBorderDisabled: neutral.border,
  }
}

const statusSlot = (slot: string, set: ColorSet, tint: string) => ({
  [slot]: set.DEFAULT,
  [`${slot}Hover`]: set.hover,
  [`${slot}Active`]: set.active,
  [`${slot}Bg`]: set.subtle,
  [`${slot}BgHover`]: tint,
  [`${slot}BorderHover`]: set.hover,
})

const hoverTint = (tokens: ResolvedTokens, mode: Mode, name: string) =>
  strongTint(
    tokens.color[mode].sets[name],
    tokens.palettes[tokens.palette[name]][HOVER_STEPS[mode].background],
    MIN_TEXT_CONTRAST,
  )

// antd's info is its primary blue; without one it follows primary
const statusSlots = (tokens: ResolvedTokens, mode: Mode) => {
  const { sets } = tokens.color[mode]
  const source = (name: string) => (name === 'info' && !sets.info ? 'primary' : name)
  return Object.assign(
    {},
    ...Object.entries(STATUS_SLOTS)
      .map(([name, slot]) => [source(name), slot])
      .filter(([name]) => sets[name])
      .map(([name, slot]) => statusSlot(slot, sets[name], hoverTint(tokens, mode, name))),
  )
}

const textSlots = ({ neutral, sets }: ModeColors) => ({
  colorLink: sets.primary.DEFAULT,
  colorLinkHover: sets.primary.hover,
  colorLinkActive: sets.primary.active,
  colorTextPlaceholder: neutral.mutedForeground,
  colorTextTertiary: neutral.mutedForeground,
  colorTextDescription: neutral.mutedForeground,
  // antd has one text colour for every solid fill: primary's, fixed below for the other fills
  colorTextLightSolid: sets.primary.foreground,
})

const AVATAR_STEPS = ['600', '700', '800', '900'] as const
const MIN_TEXT_CONTRAST = 4.5

// antd fills an Avatar with colorTextPlaceholder: a gray step that keeps its white text readable
function avatarFill(tokens: ResolvedTokens): string {
  const gray = tokens.palettes[tokens.palette.gray]
  const step = AVATAR_STEPS.find(candidate => contrast(WHITE, gray[candidate]) >= MIN_TEXT_CONTRAST)
  return gray[step ?? '950']
}

// An off Switch's track: visible on the page, and its text (one colour for both states) readable
const switchTrack = ({ neutral, sets }: ModeColors) =>
  contrast(sets.primary.foreground, neutral.input) >= MIN_TEXT_CONTRAST
    ? neutral.input
    : neutral.mutedForeground

// A plain Progress and a processing Tag or Badge read antd's info: primary instead, info set or not
function primaryAsInfo(tokens: ResolvedTokens, mode: Mode) {
  const primary = tokens.color[mode].sets.primary
  const scale = tokens.palettes[tokens.palette.primary]
  return {
    Progress: { defaultColor: primary.DEFAULT, colorWhite: primary.foreground },
    Tag: {
      colorInfo: primary.DEFAULT,
      colorInfoBg: primary.subtle,
      colorInfoBorder: scale[HOVER_STEPS[mode].border],
    },
    Badge: { colorInfo: primary.DEFAULT, colorInfoTextHover: primary.hover },
  }
}

function componentTokens(tokens: ResolvedTokens, mode: Mode) {
  const { neutral, sets } = tokens.color[mode]
  const dangerOnDark = tokens.color.dark.sets.danger
  const solid = (names: string[], color: string) =>
    Object.fromEntries(names.map(name => [name, { colorTextLightSolid: color }]))
  const asInfo = primaryAsInfo(tokens, mode)
  // a Badge count and a Dropdown danger item lie on the danger fill
  const onDanger = { colorTextLightSolid: sets.danger.foreground }

  return {
    ...solid(ALWAYS_DARK_SURFACES, WHITE),
    ...asInfo,
    Badge: { ...asInfo.Badge, ...onDanger },
    Dropdown: onDanger,
    // the selected item is the exception on a dark Menu: it sits on the primary or danger fill
    Menu: {
      colorTextLightSolid: WHITE,
      darkItemSelectedColor: sets.primary.foreground,
      darkDangerItemSelectedColor: sets.danger.foreground,
      // at rest it is text on the dark menu, in light mode too
      darkDangerItemColor: dangerOnDark.DEFAULT,
      darkDangerItemHoverColor: dangerOnDark.hover,
      darkItemDisabledColor: tokens.color.dark.neutral.disabledForeground,
    },
    Avatar: { colorTextLightSolid: WHITE, colorTextPlaceholder: avatarFill(tokens) },
    Button: {
      // flat, like the other libraries; extensions can bring antd's shadow back
      defaultShadow: NONE,
      primaryShadow: NONE,
      dangerShadow: NONE,
      dangerColor: sets.danger.foreground,
      // a pressed text or filled button lies on it; its focus ring comes from the bridge CSS
      colorPrimaryBorder: hoverTint(tokens, mode, 'primary'),
    },
    // the track is drawn on the page: colorBgLayout would make it invisible
    Segmented: { trackBg: neutral.muted },
    Switch: { colorTextQuaternary: switchTrack(tokens.color[mode]) },
    ...Object.fromEntries(
      CHECKBOX_OWNERS.map(name => [name, { borderRadiusSM: checkboxRadius(tokens.radius) }]),
    ),
  }
}

export function translateAntd(tokens: ResolvedTokens): AntdTheme {
  const modeTheme = (mode: Mode) => {
    const colors = tokens.color[mode]
    const dangerTint = hoverTint(tokens, mode, 'danger')
    return {
      token: {
        ...sharedTokens(tokens),
        ...primarySlots(tokens, mode),
        ...neutralSlots(colors.neutral),
        ...statusSlots(tokens, mode),
        // antd's two more danger tints, under the text of a filled or text button
        colorErrorBgFilledHover: dangerTint,
        colorErrorBgActive: dangerTint,
        ...textSlots(colors),
      },
      components: componentTokens(tokens, mode),
    }
  }

  return { light: modeTheme('light'), dark: modeTheme('dark') }
}

export const checkAntdExtensions = (
  tokens: ResolvedTokens,
  extensions: Record<string, unknown> | undefined,
): Issue[] =>
  ownedWarnings(tokens, extensions, {
    library: 'antd',
    build: theme => ({ token: translateAntd(theme).light.token }),
    outcome: "antd takes yours, Tailwind's classes do not",
  })
