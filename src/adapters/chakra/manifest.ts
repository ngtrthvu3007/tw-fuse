import type { Adapter } from '../contract.ts'
import type { ChakraTheme } from './shape.ts'
import { translateChakra } from './translate.ts'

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
    disabledForeground: 'unsupported',
    'primary.*': 'mapped',
    'danger.*': 'mapped',
    radius: 'mapped',
    font: 'mapped',
    z: 'mapped',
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
  // its buttons' colour transition
  motion: { duration: '200ms', easing: 'ease' },
}
