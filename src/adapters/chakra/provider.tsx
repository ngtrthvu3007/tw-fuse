import { useMemo, type ReactNode } from 'react'
import {
  ChakraProvider,
  createSystem,
  defaultConfig,
  defineConfig,
  type SystemConfig,
} from '@chakra-ui/react'

import { TokenProvider } from '../../runtime/index.ts'
import type { Mode, Tokens } from '../../types.ts'
import { RECIPE_FIXES } from './recipes.ts'
import type { ChakraTheme } from './shape.ts'

export type { ChakraTheme } from './shape.ts'
export type FuseOptions = SystemConfig

// sub-layers of `chakra`: its own `base` would collide with Tailwind's and the rest would land
// after `utilities`
const LAYERS = {
  reset: 'chakra.reset',
  base: 'chakra.base',
  tokens: 'chakra.tokens',
  recipes: 'chakra.recipes',
}

export type FuseProviderProps = {
  theme: ChakraTheme
  extensions?: SystemConfig
  tokens: Record<Mode, Tokens>
  layers?: string
  options?: FuseOptions
  children: ReactNode
}

export function FuseProvider({ theme, extensions, tokens, options, children }: FuseProviderProps) {
  const system = useMemo(() => {
    const ours = defineConfig({
      preflight: false,
      layers: LAYERS,
      // Chakra has no global primary: primary is the default palette; the page background follows
      // the token
      globalCss: { html: { colorPalette: 'primary', bg: 'var(--fuse-background)' } },
      theme: { tokens: theme.tokens, semanticTokens: theme.semanticTokens },
    })
    // how components look: under the user's own recipes
    const defaults = defineConfig({ theme: RECIPE_FIXES })
    return createSystem(defaultConfig, defaults, options ?? {}, extensions ?? {}, ours)
  }, [theme, extensions, options])

  return (
    <ChakraProvider value={system}>
      <TokenProvider tokens={tokens}>{children}</TokenProvider>
    </ChakraProvider>
  )
}
