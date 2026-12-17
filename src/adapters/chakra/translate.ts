import type { Both, ChakraTheme } from './shape.ts'
import { STEPS, type ResolvedTokens } from '../../types.ts'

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
  }
}

function semanticColors(tokens: ResolvedTokens, names: string[]) {
  const set = (name: string, key: SetKey) => both(mode => tokens.color[mode].sets[name][key])
  const neutral = (key: keyof Neutral) => both(mode => tokens.color[mode].neutral[key])
  // Chakra's eight palette keys, filled from our five names, plus hover / active for the button
  // recipe
  const palette = (name: string) => ({
    solid: set(name, 'DEFAULT'),
    contrast: set(name, 'foreground'),
    fg: set(name, 'DEFAULT'),
    muted: set(name, 'subtle'),
    subtle: set(name, 'subtle'),
    emphasized: set(name, 'hover'),
    focusRing: neutral('ring'),
    border: set(name, 'DEFAULT'),
    hover: set(name, 'hover'),
    active: set(name, 'active'),
  })

  const danger = set('danger', 'DEFAULT')

  return {
    ...Object.fromEntries(names.map(name => [name, palette(name)])),
    bg: { DEFAULT: neutral('surface'), panel: neutral('surface'), muted: neutral('muted') },
    fg: { DEFAULT: neutral('foreground'), muted: neutral('mutedForeground'), error: danger },
    border: {
      DEFAULT: neutral('border'),
      error: danger,
      control: neutral('input'),
      // Chakra outlines its checkboxes and radios with this one
      emphasized: neutral('input'),
    },
  }
}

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
  }
}
