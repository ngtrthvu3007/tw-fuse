import type { Adapter } from '../contract.ts'
import { components } from '../marks.ts'
import { ownedWarnings } from '../owned.ts'
import type { MuiTheme } from './shape.ts'
import { translateMui } from './translate.ts'

// what provider.tsx puts last, in the shape of MUI's ThemeOptions
const checkMuiExtensions: Adapter['check'] = (tokens, extensions) => {
  const { palette, ...rest } = extensions ?? {}
  return [
    ...ownedWarnings(tokens, rest, {
      library: 'mui',
      build: theme => {
        const { light, dark, borderRadius, fontFamily, ...own } = translateMui(theme)
        return {
          ...own,
          colorSchemes: { light: { palette: light }, dark: { palette: dark } },
          shape: { borderRadius },
          typography: { fontFamily },
        }
      },
      outcome: 'yours is ignored',
    }),
    ...ownedWarnings(tokens, palette ? { palette } : {}, {
      library: 'mui',
      build: theme => ({ palette: translateMui(theme).light }),
      outcome: "MUI takes yours in light mode only, Tailwind's classes never",
    }),
  ]
}

// MUI names its components MuiButton, MuiCard…
const MUI_NAME = /^Mui[A-Z]/

export const muiAdapter: Adapter<MuiTheme> = {
  name: 'mui',
  layer: 'mui',
  packages: { '@mui/material': '^9.1', '@emotion/react': '^11', '@emotion/styled': '^11' },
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
    motion: 'mapped',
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
  check: checkMuiExtensions,
  // a button's colour change (transitions.duration.short, easing.easeInOut)
  motion: { duration: 250, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' },
  breakpoints: { sm: 600, md: 900, lg: 1200, xl: 1536 },
  themeMarks: {
    find: extensions =>
      components(extensions, (name, options) => MUI_NAME.test(name) || 'styleOverrides' in options),
    shape: 'components.MuiButton with styleOverrides or defaultProps',
  },
}
