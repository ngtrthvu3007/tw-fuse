export type MantineTheme = {
  colors: Record<string, string[]>
  primaryColor: string
  primaryShade: { light: number; dark: number }
  radius: { sm: string; md: string; lg: string }
  defaultRadius: 'md'
  fontFamily: string
  zIndex: { modal: number; popover: number; tooltip: number }
}
