import type { Mode, ResolvedTokens } from '../../types.ts'

// antd's own slots for extra colours; other colour names only reach Tailwind and the hooks
const STATUS_SLOTS = {
  success: 'colorSuccess',
  warning: 'colorWarning',
  info: 'colorInfo',
} as const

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

const statusSlots = (sets: ModeColors['sets']) =>
  Object.fromEntries(
    Object.entries(STATUS_SLOTS)
      .filter(([name]) => sets[name])
      .map(([name, slot]) => [slot, sets[name].DEFAULT]),
  )

export function translateAntd(
  tokens: ResolvedTokens,
): Record<Mode, Record<string, string | number>> {
  const modeTokens = (mode: Mode) => {
    const { neutral, sets } = tokens.color[mode]
    return {
      ...sharedTokens(tokens),
      ...primarySlots(tokens, mode),
      colorError: sets.danger.DEFAULT,
      // antd has one text colour for every solid button
      colorTextLightSolid: sets.primary.foreground,
      ...neutralSlots(neutral),
      ...statusSlots(sets),
    }
  }

  return { light: modeTokens('light'), dark: modeTokens('dark') }
}
