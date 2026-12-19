export type MantineTheme = {
  colors: Record<string, string[]>
  primaryColor: string
  primaryShade: { light: number; dark: number }
  radius: { sm: string; md: string; lg: string }
  defaultRadius: 'md'
  checkboxRadius: string
  fontFamily: string
  zIndex: { modal: number; popover: number; tooltip: number }
  /** a theme override under the user's own */
  defaults: {
    respectReducedMotion: boolean
    components?: {
      Collapse: { defaultProps: { transitionDuration: number; transitionTimingFunction: string } }
    }
  }
}
