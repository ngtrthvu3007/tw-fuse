import type { Both, ChakraTheme } from './shape.ts'
import { strongTint } from '../../core/index.ts'
import { STEPS, type Mode, type ResolvedTokens, type Step } from '../../types.ts'

// The palettes Chakra's Alert, Toast and invalid states ask for, by the role that fills them
const STATUS_PALETTES = { danger: 'red', success: 'green', warning: 'orange', info: 'blue' }
const STATUS_TEXT = ['success', 'warning', 'info']

type Neutral = ResolvedTokens['color']['light']['neutral']
type SetKey = keyof ResolvedTokens['color']['light']['sets'][string]

const both = (pickColor: (mode: 'light' | 'dark') => string): Both => ({
  value: { _light: pickColor('light'), _dark: pickColor('dark') },
})

function rawTokens(tokens: ResolvedTokens, names: string[]): ChakraTheme['tokens'] {
  const scale = (name: string) =>
    Object.fromEntries(
      STEPS.map(step => [step, { value: tokens.palettes[tokens.palette[name]][step] }]),
    )
  const zIndex = Object.entries(tokens.z).map(([layer, value]) => [layer, { value }])

  return {
    // gray too: Chakra's own semantic tokens (bg.emphasized, fg.subtle …) read it
    colors: Object.fromEntries([...names, 'gray'].map(name => [name, scale(name)])),
    radii: {
      sm: { value: `${tokens.radius.sm}px` },
      md: { value: `${tokens.radius.md}px` },
      lg: { value: `${tokens.radius.lg}px` },
    },
    fonts: { body: { value: tokens.font.sans }, heading: { value: tokens.font.sans } },
    zIndex: Object.fromEntries(zIndex),
    // what Button, Collapsible and Dialog read
    ...(tokens.motion && { durations: { moderate: { value: `${tokens.motion.duration}ms` } } }),
  }
}

// one step from Chakra's tint, and from bg.muted: the chosen segment lies on that
const MIN_TICK_CONTRAST = 3
const TINT_STEPS = { light: '200', dark: '900' } as const
const NEUTRAL_STEPS = { light: '200', dark: '700' } as const

const colorReader = (tokens: ResolvedTokens) => ({
  step: (name: string, steps: Record<Mode, Step>) =>
    both(mode => tokens.palettes[tokens.palette[name]][steps[mode]]),
  set: (name: string, key: SetKey) => both(mode => tokens.color[mode].sets[name][key]),
  neutral: (key: keyof Neutral) => both(mode => tokens.color[mode].neutral[key]),
})

function palettes(tokens: ResolvedTokens, names: string[]) {
  const { set, neutral } = colorReader(tokens)
  // Chakra's eight palette keys from our five names, plus hover / active for the button recipe
  const palette = (name: string) => ({
    solid: set(name, 'DEFAULT'),
    contrast: set(name, 'foreground'),
    fg: set(name, 'DEFAULT'),
    muted: set(name, 'subtle'),
    subtle: set(name, 'subtle'),
    // a stronger tint, under text in the colour itself
    emphasized: both(mode =>
      strongTint(
        tokens.color[mode].sets[name],
        tokens.palettes[tokens.palette[name]][TINT_STEPS[mode]],
        MIN_TICK_CONTRAST,
      ),
    ),
    focusRing: neutral('ring'),
    border: set(name, 'DEFAULT'),
    hover: set(name, 'hover'),
    active: set(name, 'active'),
  })

  const status = Object.entries(STATUS_PALETTES).filter(([name]) => names.includes(name))

  return Object.fromEntries([
    ...status.map(([name, chakra]) => [chakra, palette(name)]),
    ...names.map(name => [name, palette(name)]),
  ])
}

function semanticColors(tokens: ResolvedTokens, names: string[]) {
  const { set, neutral, step } = colorReader(tokens)
  const danger = set('danger', 'DEFAULT')
  const statusText = STATUS_TEXT.filter(name => names.includes(name))

  return {
    ...palettes(tokens, names),
    // Chakra's gray-400 is too pale for a ring
    gray: { focusRing: neutral('ring') },
    bg: {
      DEFAULT: neutral('surface'),
      panel: neutral('surface'),
      muted: neutral('muted'),
      emphasized: step('gray', NEUTRAL_STEPS),
    },
    fg: {
      DEFAULT: neutral('foreground'),
      muted: neutral('mutedForeground'),
      subtle: neutral('mutedForeground'),
      // ours: the disabled recipes in recipes.ts read it
      disabled: neutral('disabledForeground'),
      error: danger,
      ...Object.fromEntries(statusText.map(name => [name, set(name, 'DEFAULT')])),
    },
    border: {
      DEFAULT: neutral('border'),
      error: danger,
      control: neutral('input'),
      // Chakra outlines its checkboxes and radios with this one
      emphasized: neutral('input'),
    },
  }
}

// Chakra's recipes set no easing: theme.motion's, for Chakra's parts only; a recipe's still wins
const chakraEasing = (easing: string) => ({
  "[class*='chakra-']": { transitionTimingFunction: easing, animationTimingFunction: easing },
})

export function translateChakra(tokens: ResolvedTokens): ChakraTheme {
  const names = Object.keys(tokens.color.light.sets)
  return {
    tokens: rawTokens(tokens, names),
    semanticTokens: {
      colors: semanticColors(tokens, names),
      // components read l1 / l2 / l3, not the radius scale itself
      radii: {
        l1: { value: '{radii.sm}' },
        l2: { value: '{radii.md}' },
        l3: { value: '{radii.lg}' },
      },
    },
    ...(tokens.motion && { globalCss: chakraEasing(tokens.motion.easing) }),
  }
}
