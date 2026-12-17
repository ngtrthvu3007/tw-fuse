import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import GlobalStyles from '@mui/material/GlobalStyles'
import {
  StyledEngineProvider,
  ThemeProvider,
  createTheme,
  useColorScheme,
  type ThemeOptions,
} from '@mui/material/styles'

import { TokenProvider, readMode } from '../../runtime/index.ts'
import type { Mode, Tokens } from '../../types.ts'
import { merge, type Plain } from './merge.ts'
import type { MuiTheme } from './shape.ts'

export type { MuiTheme } from './shape.ts'
export type FuseOptions = ThemeOptions

// observes data-mode directly: reading it through a hydration snapshot made MUI and the attribute
// flip (React #185)
function ModeSync() {
  const { mode, setMode } = useColorScheme()
  const latest = useRef({ mode, setMode })

  latest.current = { mode, setMode }
  useEffect(() => {
    const sync = () => {
      const current = readMode()
      if (latest.current.mode !== current) {
        latest.current.setMode(current)
      }
    }

    sync()

    const observer = new MutationObserver(sync)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-mode'] })

    return () => observer.disconnect()
  }, [])

  return null
}

export type FuseProviderProps = {
  theme: MuiTheme
  extensions?: ThemeOptions
  tokens: Record<Mode, Tokens>
  /**
   * the @layer statement: Emotion prepends its sheet, so MUI's sheet must declare the order itself
   */
  layers: string
  options?: FuseOptions
  children: ReactNode
}

export function MuiThemeLayer({
  theme,
  extensions,
  tokens,
  layers,
  options,
  children,
}: FuseProviderProps) {
  const muiTheme = useMemo(() => {
    const ours: ThemeOptions = {
      cssVariables: { colorSchemeSelector: '[data-mode=%s]' },
      colorSchemes: { light: { palette: theme.light }, dark: { palette: theme.dark } },
      shape: { borderRadius: theme.borderRadius },
      spacing: theme.spacing,
      typography: { fontFamily: theme.fontFamily },
      zIndex: theme.zIndex,
      // MUI draws these from fixed alphas / lighten(divider) rather than the palette, and shows
      // keyboard focus as a ripple only
      components: {
        MuiOutlinedInput: {
          styleOverrides: {
            root: { backgroundColor: 'var(--fuse-surface)' },
            notchedOutline: { borderColor: 'var(--fuse-input)' },
          },
        },
        // in dark mode MUI lightens a raised surface (Dialog, Menu) with a white gradient: the surface
        // token is what the text colours were picked for
        MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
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
      },
    }
    // the user's options first, ours last: ours wins only on the keys it sets
    return createTheme(
      merge((options ?? {}) as Plain, (extensions ?? {}) as Plain, ours as Plain) as ThemeOptions,
    )
  }, [theme, extensions, options])

  return (
    <>
      <GlobalStyles styles={layers} />
      <ThemeProvider theme={muiTheme} storageManager={null} defaultMode={readMode()}>
        <ModeSync />
        <TokenProvider tokens={tokens}>{children}</TokenProvider>
      </ThemeProvider>
    </>
  )
}

export function FuseProvider(props: FuseProviderProps) {
  return (
    <StyledEngineProvider enableCssLayer>
      <MuiThemeLayer {...props} />
    </StyledEngineProvider>
  )
}
