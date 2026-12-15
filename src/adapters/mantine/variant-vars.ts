// Mantine derives its light / subtle / outline colours from primaryShade, which tw-fuse sets for
// filled contrast; in dark mode that lands on step 50 text. These variables point them at the tokens.
export const MANTINE_DARK = 'dark'
const HOVER_TINT = '12%'

export function variantVars(colors: string[]): Record<string, string> {
  const themeColors = colors.filter(color => color !== MANTINE_DARK)

  return Object.fromEntries(
    themeColors.flatMap(color => {
      const token = `var(--fuse-${color})`
      const subtle = `var(--fuse-${color}-subtle)`
      const name = `--mantine-color-${color}`
      return [
        [`${name}-light`, subtle],
        [`${name}-light-hover`, `color-mix(in srgb, ${token} ${HOVER_TINT}, ${subtle})`],
        [`${name}-light-color`, token],
        [`${name}-outline`, token],
        [`${name}-outline-hover`, subtle],
      ]
    }),
  )
}
