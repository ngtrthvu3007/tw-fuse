export type Both = { value: { _light: string; _dark: string } }
export type Value<Type> = { value: Type }

type Easing = { transitionTimingFunction: string; animationTimingFunction: string }

export type ChakraTheme = {
  tokens: {
    colors: Record<string, Record<string, Value<string>>>
    radii: Record<'sm' | 'md' | 'lg', Value<string>>
    fonts: { body: Value<string>; heading: Value<string> }
    zIndex: Record<string, Value<number>>
    durations?: { moderate: Value<string> }
  }

  semanticTokens: {
    colors: Record<string, Record<string, Both>> & {
      bg: Record<string, Both>
      fg: Record<string, Both>
      border: Record<string, Both>
    }

    radii: Record<'l1' | 'l2' | 'l3', Value<string>>
  }

  globalCss?: Record<string, Easing>
}
