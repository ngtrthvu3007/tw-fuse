import type { MuiPalette, MuiTheme, Swatch } from './shape.ts'
import type { Mode, Motion, ResolvedTokens } from '../../types.ts'

const STATUS = ['success', 'warning', 'info'] as const
// menu and list items, an accordion and pagination fade their text by it, not text.disabled:
// the foreground at half reaches 3.2:1 on every Tailwind gray (MUI's 0.38: 2.4:1)
const DISABLED_OPACITY = 0.5

function muiPalette(tokens: ResolvedTokens, mode: Mode): MuiPalette {
  const { neutral, sets } = tokens.color[mode]
  // the contained button hovers to `dark`, so `dark` carries the hover colour
  const swatch = (name: string): Swatch => ({
    main: sets[name].DEFAULT,
    dark: sets[name].hover,
    contrastText: sets[name].foreground,
  })

  const statuses = STATUS.filter(status => sets[status]).map(status => [status, swatch(status)])

  return {
    primary: swatch('primary'),
    error: swatch('danger'),
    ...Object.fromEntries(statuses),
    background: { default: neutral.background, paper: neutral.surface },
    text: {
      primary: neutral.foreground,
      secondary: neutral.mutedForeground,
      disabled: neutral.disabledForeground,
    },
    action: {
      disabledBackground: neutral.muted,
      disabled: neutral.disabledForeground,
      disabledOpacity: DISABLED_OPACITY,
    },
    divider: neutral.border,
  }
}

// a colour change, Fade, Zoom, Slide, Collapse, a dialog; shortest, shorter and complex keep MUI's
const muiTransitions = ({ duration, easing }: Motion) => ({
  duration: {
    short: duration,
    standard: duration,
    enteringScreen: duration,
    leavingScreen: duration,
  },
  easing: { easeInOut: easing },
})

export function translateMui(tokens: ResolvedTokens): MuiTheme {
  return {
    light: muiPalette(tokens, 'light'),
    dark: muiPalette(tokens, 'dark'),
    borderRadius: tokens.radius.md,
    spacing: tokens.spacing,
    fontFamily: tokens.font.sans,
    zIndex: { modal: tokens.z.modal, snackbar: tokens.z.toast, tooltip: tokens.z.tooltip },
    ...(tokens.motion && { transitions: muiTransitions(tokens.motion) }),
  }
}
