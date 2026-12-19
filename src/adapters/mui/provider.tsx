import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import GlobalStyles from '@mui/material/GlobalStyles'
import {
  StyledEngineProvider,
  ThemeProvider,
  createTheme,
  useColorScheme,
  type ThemeOptions,
} from '@mui/material/styles'

import { TokenProvider, readMode, setMode as setFuseMode } from '../../runtime/index.ts'
import type { Mode, Tokens } from '../../types.ts'
import { merge, type Plain } from './merge.ts'
import { COMPONENT_OVERRIDES } from './overrides.ts'
import type { MuiTheme } from './shape.ts'

export type { MuiTheme } from './shape.ts'
export type FuseOptions = ThemeOptions

// observes data-mode directly: a hydration snapshot made MUI and the attribute flip (React #185)
function ModeSync() {
  const { mode, setMode } = useColorScheme()
  const latest = useRef({ mode, setMode })
  // the mode tw-fuse last handed MUI: any other one came from MUI's own setMode
  const handed = useRef<string | undefined>(readMode())

  latest.current = { mode, setMode }
  useEffect(() => {
    if (mode && mode !== handed.current) {
      handed.current = mode
      setFuseMode(mode)
    }
  }, [mode])
  useEffect(() => {
    const sync = () => {
      const current = readMode()
      if (latest.current.mode !== current) {
        handed.current = current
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
  /** the @layer statement: Emotion prepends its sheet, so MUI's must declare the order itself */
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
      // a key set to undefined would replace the user's transitions in merge()
      ...(theme.transitions && { transitions: theme.transitions }),
    }
    // how components look: under the user's own component settings; the theme's values: over them
    // reduced motion: MUI 9.1+ stops its transitions under the OS setting
    const defaults: ThemeOptions = {
      components: COMPONENT_OVERRIDES,
      motion: { reducedMotion: 'system' },
    }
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
