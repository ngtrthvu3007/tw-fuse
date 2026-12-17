// Mantine derives its light / subtle / outline colours from primaryShade, which tw-fuse sets for
// filled contrast; in dark mode that lands on step 50 text. These variables point them at the tokens.
export const MANTINE_DARK = 'dark'
export const MANTINE_GRAY = 'gray'
const MANTINE_OWN = new Set([MANTINE_DARK, MANTINE_GRAY])
const HOVER_TINT = '12%'

// The default Avatar and gray badges: no --fuse-gray to read, so a neutral fill that shows on the page
const GRAY_LIGHT = {
  '--mantine-color-gray-light': 'var(--fuse-border)',
  '--mantine-color-gray-light-hover': 'var(--fuse-muted)',
  '--mantine-color-gray-light-color': 'var(--fuse-foreground)',
}

export function variantVars(colors: string[]): Record<string, string> {
  const themeColors = colors.filter(color => !MANTINE_OWN.has(color))

  const ofColors = Object.fromEntries(
    themeColors.flatMap(color => {
      const token = `var(--fuse-${color})`
      const subtle = `var(--fuse-${color}-subtle)`
      const name = `--mantine-color-${color}`
      return [
        // the token, not the tuple shade: primaryShade is primary's step, and an override reaches it
        [`${name}-filled`, token],
        [`${name}-filled-hover`, `var(--fuse-${color}-hover)`],
        [`${name}-light`, subtle],
        [`${name}-light-hover`, `color-mix(in srgb, ${token} ${HOVER_TINT}, ${subtle})`],
        [`${name}-light-color`, token],
        [`${name}-outline`, token],
        [`${name}-outline-hover`, subtle],
      ]
    }),
  )

  return { ...GRAY_LIGHT, ...ofColors }
}

type TextOn = (color: string | undefined) => string | undefined

// Mantine picks the text of a fill in JS, from the light shade only: the token's foreground instead.
// undefined for a colour that is not the theme's, or one step of it ('danger.3')
export const filledText =
  (colors: string[], primaryColor: string): TextOn =>
  (color = primaryColor) =>
    colors.includes(color) && !MANTINE_OWN.has(color)
      ? `var(--fuse-${color}-foreground)`
      : undefined

// The components that compute it themselves instead of asking the theme's variantColorResolver
const FILLED_TEXT_VARS = {
  Checkbox: 'checkbox-icon',
  Indicator: 'indicator-text',
  PaginationRoot: 'pagination-active',
  Radio: 'radio-icon',
  Stepper: 'stepper-icon',
  Tabs: 'tabs-text',
  Timeline: 'tl-icon',
}

type FilledProps = { color?: string; iconColor?: string; variant?: string }
type ComponentVars = { vars(theme: unknown, props: FilledProps): Record<string, object> }

export const filledTextVars = (textOn: TextOn) =>
  Object.fromEntries(
    Object.entries(FILLED_TEXT_VARS).map(([name, variable]) => [
      name,
      {
        vars: (_theme, { color, iconColor, variant }) => {
          const text = iconColor || variant === 'outline' ? undefined : textOn(color)
          return text ? { root: { [`--${variable}-color`]: text } } : {}
        },
      },
    ]),
  ) as Record<keyof typeof FILLED_TEXT_VARS, ComponentVars>
