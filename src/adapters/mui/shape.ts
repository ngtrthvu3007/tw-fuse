// Types only, shared by the provider (run time) and the translator (build time) without crossing
// the boundary
export type Swatch = { main: string; dark: string; contrastText: string }
export type MuiPalette = {
  primary: Swatch
  error: Swatch
  success?: Swatch
  warning?: Swatch
  info?: Swatch
  background: { default: string; paper: string }
  text: { primary: string; secondary: string; disabled: string }
  action: { disabledBackground: string; disabled: string }
  divider: string
}

export type MuiTheme = {
  light: MuiPalette
  dark: MuiPalette
  borderRadius: number
  spacing: number
  fontFamily: string
  zIndex: { modal: number; snackbar: number; tooltip: number }
}
