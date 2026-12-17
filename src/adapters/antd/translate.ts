import { contrast } from '../../core/contrast.ts'
import { checkboxRadius } from '../../core/tokens.ts'
import { WHITE } from '../../core/pick.ts'
import type { ColorSet, Issue, Mode, ResolvedTokens } from '../../types.ts'
import type { AntdTheme } from './theme-config.ts'

// antd's own slots for status colours; other colour names only reach Tailwind and the hooks
const STATUS_SLOTS = {
  danger: 'colorError',
  success: 'colorSuccess',
  warning: 'colorWarning',
  info: 'colorInfo',
} as const

// antd draws white text with colorTextLightSolid on surfaces that stay dark in both modes (and on the
// Avatar, below); the global token is primary's foreground, which is dark in dark mode
const ALWAYS_DARK_SURFACES = ['Tooltip', 'Layout', 'Image', 'Upload', 'Spin', 'BackTop']
// they draw a checkbox from their own tokens
const CHECKBOX_OWNERS = ['Checkbox', 'Tree', 'TreeSelect', 'Cascader']
// and on the danger fill (Badge count, Dropdown danger item)
const DANGER_SURFACES = ['Badge', 'Dropdown']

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
  }
}

// the 10 primary slots; slot 3 is the ring because antd draws its focus outline with
// colorPrimaryBorder
function primarySlots(tokens: ResolvedTokens, mode: Mode) {
  const { neutral, sets } = tokens.color[mode]
  const primary = sets.primary
  const scale = tokens.palettes[tokens.palette.primary]

  return {
    colorPrimaryBg: primary.subtle,
    colorPrimaryBgHover: scale[HOVER_STEPS[mode].background],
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
    colorTextDisabled: neutral.disabledForeground,
    colorBorderDisabled: neutral.border,
  }
}

// the fill, its hover / active and its tint, under antd's names for that status
const statusSlot = (slot: string, set: ColorSet) => ({
  [slot]: set.DEFAULT,
  [`${slot}Hover`]: set.hover,
  [`${slot}Active`]: set.active,
  [`${slot}Bg`]: set.subtle,
})

// antd's info is its primary blue (Progress, Tag and Badge read it): without one it follows primary
const statusSlots = ({ info, ...sets }: ModeColors['sets']) => {
  const statuses: Record<string, ColorSet> = { ...sets, info: info ?? sets.primary }
  return Object.assign(
    {},
    ...Object.entries(STATUS_SLOTS)
      .filter(([name]) => statuses[name])
      .map(([name, slot]) => statusSlot(slot, statuses[name])),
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

// antd fills an Avatar with colorTextPlaceholder, which is mutedForeground here: the gray step that
// keeps its white text readable
function avatarFill(tokens: ResolvedTokens): string {
  const gray = tokens.palettes[tokens.palette.gray]
  const step = AVATAR_STEPS.find(candidate => contrast(WHITE, gray[candidate]) >= MIN_TEXT_CONTRAST)
  return gray[step ?? '950']
}

// The track of a Switch that is off: it stands out on the page, and its text (antd has one colour for
// both states) is readable
const switchTrack = ({ neutral, sets }: ModeColors) =>
  contrast(sets.primary.foreground, neutral.input) >= MIN_TEXT_CONTRAST
    ? neutral.input
    : neutral.mutedForeground

function componentTokens(tokens: ResolvedTokens, mode: Mode) {
  const { neutral, sets } = tokens.color[mode]
  const dangerOnDark = tokens.color.dark.sets.danger
  const solid = (names: string[], color: string) =>
    Object.fromEntries(names.map(name => [name, { colorTextLightSolid: color }]))

  return {
    ...solid(ALWAYS_DARK_SURFACES, WHITE),
    ...solid(DANGER_SURFACES, sets.danger.foreground),
    // the selected item is the exception on a dark Menu: it sits on the primary or danger fill
    Menu: {
      colorTextLightSolid: WHITE,
      darkItemSelectedColor: sets.primary.foreground,
      darkDangerItemSelectedColor: sets.danger.foreground,
      // at rest it is text on the dark menu, in light mode too
      darkDangerItemColor: dangerOnDark.DEFAULT,
      darkDangerItemHoverColor: dangerOnDark.hover,
    },
    Avatar: { colorTextLightSolid: WHITE, colorTextPlaceholder: avatarFill(tokens) },
    Button: { dangerColor: sets.danger.foreground },
    // the track is drawn on the page: colorBgLayout would make it invisible
    Segmented: { trackBg: neutral.muted },
    Switch: { colorTextQuaternary: switchTrack(tokens.color[mode]) },
    // antd's white as text on a fill, inside the bar
    Progress: { colorWhite: (sets.info ?? sets.primary).foreground },
    ...Object.fromEntries(
      CHECKBOX_OWNERS.map(name => [name, { borderRadiusSM: checkboxRadius(tokens.radius) }]),
    ),
  }
}

export function translateAntd(tokens: ResolvedTokens): AntdTheme {
  const modeTheme = (mode: Mode) => {
    const colors = tokens.color[mode]
    return {
      token: {
        ...sharedTokens(tokens),
        ...primarySlots(tokens, mode),
        ...neutralSlots(colors.neutral),
        ...statusSlots(colors.sets),
        ...textSlots(colors),
      },
      components: componentTokens(tokens, mode),
    }
  }

  return { light: modeTheme('light'), dark: modeTheme('dark') }
}

const PROBE = '#010203'

// The theme name an antd token comes from, for the override that changes antd and Tailwind together:
// the one whose change reaches the token (two names can hold the same colour: ring and primary)
function themeNameOf(tokens: ResolvedTokens, key: string): string | undefined {
  const { neutral, sets } = tokens.color.light
  const reaches = (light: ModeColors) =>
    translateAntd({ ...tokens, color: { ...tokens.color, light } }).light.token[key] === PROBE
  const setNames = Object.entries(sets).flatMap(([name, set]) =>
    Object.keys(set).map(slot => ({ name, slot })),
  )

  const inNeutral = Object.keys(neutral).find(name =>
    reaches({ sets, neutral: { ...neutral, [name]: PROBE } }),
  )
  const inSets = setNames.find(({ name, slot }) =>
    reaches({ neutral, sets: { ...sets, [name]: { ...sets[name], [slot]: PROBE } } }),
  )

  return inNeutral ?? (inSets && `${inSets.name}.${inSets.slot}`)
}

// extensions.antd.token beats tw-fuse's value in antd only: Tailwind's classes keep the theme's
export function checkAntdExtensions(
  tokens: ResolvedTokens,
  extensions: Record<string, unknown> | undefined,
): Issue[] {
  const token = extensions?.token
  if (typeof token !== 'object' || token === null) {
    return []
  }

  const ours = translateAntd(tokens).light.token

  return Object.keys(token)
    .filter(key => key in ours)
    .map(key => {
      const name = themeNameOf(tokens, key)
      const hint = name ? `; theme.override.<mode>.${name} changes both` : ''
      const message = `tw-fuse sets it from the theme: antd takes yours, Tailwind's classes do not${hint}`

      return { level: 'warning', path: `extensions.antd.token.${key}`, message }
    })
}
