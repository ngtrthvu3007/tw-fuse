import type { ThemeOptions } from '@mui/material/styles'

const FOCUS_RING = {
  outline: 'var(--fuse-focus-width) solid var(--fuse-ring)',
  outlineOffset: 'var(--fuse-focus-offset)',
}

// MUI draws these from fixed alphas, not the palette, and shows keyboard focus as a ripple only
export const COMPONENT_OVERRIDES: ThemeOptions['components'] = {
  MuiOutlinedInput: {
    styleOverrides: {
      root: { backgroundColor: 'var(--fuse-surface)' },
      notchedOutline: { borderColor: 'var(--fuse-input)' },
    },
  },
  // in dark mode MUI lightens raised surfaces with a gradient; the text was picked for the token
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
  // the current page of a disabled Pagination: on the disabled ground, not action.selected (2.7:1)
  MuiPaginationItem: {
    styleOverrides: {
      root: { '&.Mui-selected.Mui-disabled': { backgroundColor: 'var(--fuse-muted)' } },
    },
  },
  MuiTableCell: { styleOverrides: { root: { borderBottomColor: 'var(--fuse-border)' } } },
  // a halo at 16% by default
  MuiSlider: { styleOverrides: { thumb: { '&.Mui-focusVisible': FOCUS_RING } } },
  MuiButtonBase: {
    styleOverrides: {
      root: {
        '&.Mui-focusVisible': FOCUS_RING,
        // in an AppBar, a filled Alert or a Snackbar the ring colour can be the ground itself
        '&.Mui-focusVisible:is(.MuiButton-colorInherit, .MuiIconButton-colorInherit)': {
          outlineColor: 'currentColor',
        },
      },
    },
  },
}
