import type { Adapter } from '../contract.ts'
import type { MuiTheme } from './shape.ts'
import { translateMui } from './translate.ts'

export const muiAdapter: Adapter<MuiTheme> = {
  name: 'mui',
  layer: 'mui',
  packages: { '@mui/material': '^9', '@emotion/react': '^11', '@emotion/styled': '^11' },
  translate: translateMui,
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
    spacing: 'mapped',
    focus: 'mapped',
    'z.modal': 'mapped',
    'z.toast': 'mapped',
    'z.tooltip': 'mapped',
    'z.popover': 'derived',
    'z.sticky': 'unsupported',
  },
  types: {
    imports:
      "import type { ThemeOptions } from '@mui/material/styles'\n" +
      "import type { MuiTheme } from 'tw-fuse/mui'",
    theme: 'MuiTheme',
    extensions: 'ThemeOptions',
  },
  runtimeEntry: { default: 'tw-fuse/mui', next: 'tw-fuse/mui/next' },
  nextPackages: { '@mui/material-nextjs': '^9', '@emotion/cache': '^11' },
  // its buttons' colour transition
  motion: { duration: '250ms', easing: 'cubic-bezier(0.4, 0, 0.2, 1)' },
}
