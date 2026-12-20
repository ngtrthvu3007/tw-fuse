// Types only, so the run-time provider and the build-time translator share them
export type Swatch = { main: string; dark: string; contrastText: string }
export type MuiPalette = {
  primary: Swatch
  error: Swatch
  success?: Swatch
  warning?: Swatch
  info?: Swatch
  background: { default: string; paper: string }
  text: { primary: string; secondary: string; disabled: string }
  action: { disabledBackground: string; disabled: string; disabledOpacity: number }
  divider: string
}

type Durations = Record<'short' | 'standard' | 'enteringScreen' | 'leavingScreen', number>

export type MuiTheme = {
  light: MuiPalette
  dark: MuiPalette
  borderRadius: number
  spacing: number
  fontFamily: string
  zIndex: { modal: number; snackbar: number; tooltip: number }
  transitions?: { duration: Durations; easing: { easeInOut: string } }
}
