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
import { COMPONENT_OVERRIDES } from './overrides.ts'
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
    }
    // how components look: under the user's own component settings; the theme's values: over them
    const defaults: ThemeOptions = { components: COMPONENT_OVERRIDES }
    const sources = [defaults, options ?? {}, extensions ?? {}, ours] as Plain[]
    return createTheme(merge(...sources) as ThemeOptions)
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
