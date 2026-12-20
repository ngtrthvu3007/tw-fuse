import type { Adapter } from '../contract.ts'
import { isPlain } from '../../types.ts'
import { topKeys } from '../marks.ts'
import { ownedWarnings } from '../owned.ts'
import type { ChakraTheme } from './shape.ts'
import { translateChakra } from './translate.ts'

// Chakra does not follow the OS setting; its animations and transitions all read these
const DURATIONS = ['fastest', 'faster', 'fast', 'moderate', 'slow', 'slower', 'slowest']
const BRIDGE_CSS = `@layer chakra {
  @media (prefers-reduced-motion: reduce) {
    :root {
${DURATIONS.map(name => `      --chakra-durations-${name}: 0s;`).join('\n')}
    }
  }
}
`

/** top-level keys only Chakra's system config has */
export const CHAKRA_KEYS = ['globalCss', 'conditions', 'cssVarsPrefix'] as const
// what a Chakra system's theme holds
const CHAKRA_THEME = ['tokens', 'semanticTokens', 'recipes', 'slotRecipes']

export const chakraAdapter: Adapter<ChakraTheme> = {
  name: 'chakra',
  layer: 'chakra',
  packages: { '@chakra-ui/react': '^3', '@emotion/react': '^11' },
  translate: translateChakra,
  coverage: {
    background: 'mapped',
    foreground: 'mapped',
    surface: 'mapped',
    muted: 'mapped',
    mutedForeground: 'mapped',
    border: 'mapped',
    input: 'mapped',
    ring: 'mapped',
    disabledForeground: 'mapped',
    'primary.*': 'mapped',
    'danger.*': 'mapped',
    radius: 'mapped',
    font: 'mapped',
    z: 'mapped',
    motion: 'mapped',
    focus: 'unsupported',
    spacing: 'unsupported',
  },
  types: {
    imports:
      "import type { SystemConfig } from '@chakra-ui/react'\n" +
      "import type { ChakraTheme } from 'tw-fuse/chakra'",
    theme: 'ChakraTheme',
    extensions: 'SystemConfig',
  },
  runtimeEntry: { default: 'tw-fuse/chakra', next: 'tw-fuse/chakra/next' },
  nextPackages: { '@emotion/cache': '^11' },
  css: { bridge: BRIDGE_CSS },
  check: (tokens, extensions) =>
    ownedWarnings(tokens, extensions, {
      library: 'chakra',
      build: theme => ({ theme: translateChakra(theme) }),
      outcome: 'yours is ignored',
    }),
  // durations.moderate; Chakra's recipes set no easing, so CSS's own applies
  motion: { duration: 200, easing: 'ease' },
  breakpoints: { sm: 480, md: 768, lg: 1024, xl: 1280, '2xl': 1536 },
  themeMarks: {
    find: extensions => [
      ...topKeys(extensions, CHAKRA_KEYS),
      ...(isPlain(extensions.theme) && topKeys(extensions.theme, CHAKRA_THEME).length
        ? ['theme']
        : []),
    ],
    shape: 'theme.tokens, theme.recipes and globalCss',
  },
}
