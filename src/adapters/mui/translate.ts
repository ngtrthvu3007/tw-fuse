import type { MuiPalette, MuiTheme, Swatch } from './shape.ts'
import type { Mode, ResolvedTokens } from '../../types.ts'

const STATUS = ['success', 'warning', 'info'] as const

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
    action: { disabledBackground: neutral.muted, disabled: neutral.disabledForeground },
    divider: neutral.border,
  }
}

export function translateMui(tokens: ResolvedTokens): MuiTheme {
  return {
    light: muiPalette(tokens, 'light'),
    dark: muiPalette(tokens, 'dark'),
    borderRadius: tokens.radius.md,
    spacing: tokens.spacing,
    fontFamily: tokens.font.sans,
    zIndex: { modal: tokens.z.modal, snackbar: tokens.z.toast, tooltip: tokens.z.tooltip },
  }
}
