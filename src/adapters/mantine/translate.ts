import type { MantineTheme } from './shape.ts'
import { STEPS, type ResolvedTokens, type Step } from '../../types.ts'
import { PX_PER_REM } from '../../core/index.ts'
import { MANTINE_DARK } from './variant-vars.ts'

const MANTINE_STEPS = STEPS.slice(0, 10) // Mantine tuples are 10 shades: 50 … 900

// Mantine's own `dark` palette paints dark-mode surfaces (Card, Paper, SegmentedControl): the theme
// gray instead, light text to dark ground, with the token surface and background where Mantine uses them
const DARK_STEPS: Step[] = ['300', '400', '500', '600', '700', '800', '900', '950', '950', '950']
const DARK_ROLES = { surface: 6, background: 7 }

const toRem = (px: number) => `${px / PX_PER_REM}rem`

function darkPalette(tokens: ResolvedTokens): string[] {
  const gray = tokens.palettes[tokens.palette.gray]
  const dark = DARK_STEPS.map(step => gray[step])
  dark[DARK_ROLES.surface] = tokens.color.dark.neutral.surface
  dark[DARK_ROLES.background] = tokens.color.dark.neutral.background

  return dark
}

export function translateMantine(tokens: ResolvedTokens): MantineTheme {
  const scaleOf = (name: string) =>
    MANTINE_STEPS.map(step => tokens.palettes[tokens.palette[name]][step])
  const names = Object.keys(tokens.color.light.sets)

  return {
    colors: {
      ...Object.fromEntries(names.map(name => [name, scaleOf(name)])),
      [MANTINE_DARK]: darkPalette(tokens),
    },
    primaryColor: 'primary',
    primaryShade: {
      light: MANTINE_STEPS.indexOf(tokens.step.light.primary),
      dark: MANTINE_STEPS.indexOf(tokens.step.dark.primary),
    },
    radius: {
      sm: toRem(tokens.radius.sm),
      md: toRem(tokens.radius.md),
      lg: toRem(tokens.radius.lg),
    },
    defaultRadius: 'md',
    fontFamily: tokens.font.sans,
    // Mantine's own values (modal 200, popover 300) are JS constants; the provider sets these per
    // component
    zIndex: { modal: tokens.z.modal, popover: tokens.z.popover, tooltip: tokens.z.tooltip },
  }
}
