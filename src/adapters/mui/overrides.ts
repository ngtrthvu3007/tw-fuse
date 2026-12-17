import type { ThemeOptions } from '@mui/material/styles'

// MUI draws these from fixed alphas / lighten(divider) rather than the palette, and shows keyboard
// focus as a ripple only
export const COMPONENT_OVERRIDES: ThemeOptions['components'] = {
  MuiOutlinedInput: {
    styleOverrides: {
      root: { backgroundColor: 'var(--fuse-surface)' },
      notchedOutline: { borderColor: 'var(--fuse-input)' },
    },
  },
  // in dark mode MUI lightens a raised surface (Dialog, Menu) with a white gradient: the surface
  // token is what the text colours were picked for
  MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
  MuiAvatar: {
    styleOverrides: {
      colorDefault: {
        backgroundColor: 'var(--fuse-muted-foreground)',
        color: 'var(--fuse-background)',
      },
    },
  },
  MuiToggleButton: {
    styleOverrides: {
      root: {
        '&.Mui-selected.MuiToggleButton-primary': {
          backgroundColor: 'var(--fuse-primary-subtle)',
        },
      },
    },
  },
  MuiTableCell: { styleOverrides: { root: { borderBottomColor: 'var(--fuse-border)' } } },
  MuiButtonBase: {
    styleOverrides: {
      root: {
        '&.Mui-focusVisible': {
          outline: 'var(--fuse-focus-width) solid var(--fuse-ring)',
          outlineOffset: 'var(--fuse-focus-offset)',
        },
      },
    },
  },
}
