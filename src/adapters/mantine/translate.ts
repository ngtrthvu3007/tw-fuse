import type { MantineTheme } from './shape.ts'
import { STEPS, type Motion, type ResolvedTokens, type Step } from '../../types.ts'
import { checkboxRadius, PX_PER_REM } from '../../core/index.ts'
import { MANTINE_DARK, MANTINE_GRAY } from './variant-vars.ts'

const MANTINE_STEPS = STEPS.slice(0, 10) // Mantine tuples are 10 shades: 50 … 900

// Mantine's `dark` palette paints dark-mode surfaces (Card, Paper): the theme gray instead
const DARK_STEPS: Step[] = ['300', '400', '500', '600', '700', '800', '900', '950', '950', '950']
const DARK_ROLES = { muted: 2, surface: 6, background: 7 }
// The gray step Mantine writes muted text with in light mode (a Notification's text)
const GRAY_MUTED = 6

// Mantine stops at 900; a fill at 950 still shows, since fills read the token
const shadeOf = (step: Step) => Math.min(STEPS.indexOf(step), MANTINE_STEPS.length - 1)

const toRem = (px: number) => `${px / PX_PER_REM}rem`

function darkPalette(tokens: ResolvedTokens): string[] {
  const gray = tokens.palettes[tokens.palette.gray]
  const dark = DARK_STEPS.map(step => gray[step])
  dark[DARK_ROLES.muted] = tokens.color.dark.neutral.mutedForeground
  dark[DARK_ROLES.surface] = tokens.color.dark.neutral.surface
  dark[DARK_ROLES.background] = tokens.color.dark.neutral.background

  return dark
}

// Mantine's own gray draws hovers, tracks and secondary text in light mode
function grayPalette(tokens: ResolvedTokens): string[] {
  const gray = MANTINE_STEPS.map(step => tokens.palettes[tokens.palette.gray][step])
  gray[GRAY_MUTED] = tokens.color.light.neutral.mutedForeground

  return gray
}

// Mantine has no theme-wide transition: Collapse takes it, Transition and transitionProps do not
const collapse = ({ duration, easing }: Motion) => ({
  Collapse: { defaultProps: { transitionDuration: duration, transitionTimingFunction: easing } },
})

export function translateMantine(tokens: ResolvedTokens): MantineTheme {
  const scaleOf = (name: string) =>
    MANTINE_STEPS.map(step => tokens.palettes[tokens.palette[name]][step])
  const names = Object.keys(tokens.color.light.sets)

  return {
    colors: {
      ...Object.fromEntries(names.map(name => [name, scaleOf(name)])),
      [MANTINE_GRAY]: grayPalette(tokens),
      [MANTINE_DARK]: darkPalette(tokens),
    },
    primaryColor: 'primary',
    primaryShade: {
      light: shadeOf(tokens.step.light.primary),
      dark: shadeOf(tokens.step.dark.primary),
    },
    radius: {
      sm: toRem(tokens.radius.sm),
      md: toRem(tokens.radius.md),
      lg: toRem(tokens.radius.lg),
    },
    defaultRadius: 'md',
    checkboxRadius: toRem(checkboxRadius(tokens.radius)),
    fontFamily: tokens.font.sans,
    // Mantine's own values are JS constants; the provider sets these per component
    zIndex: { modal: tokens.z.modal, popover: tokens.z.popover, tooltip: tokens.z.tooltip },
    defaults: {
      respectReducedMotion: true,
      ...(tokens.motion && { components: collapse(tokens.motion) }),
    },
  }
}
