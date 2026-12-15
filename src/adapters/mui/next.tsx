'use client'
import { AppRouterCacheProvider } from '@mui/material-nextjs/v16-appRouter'
import { MuiThemeLayer, type FuseProviderProps } from './provider.tsx'

export type { FuseOptions, MuiTheme } from './provider.tsx'

export function FuseProvider(props: FuseProviderProps) {
  return (
    <AppRouterCacheProvider options={{ enableCssLayer: true }}>
      <MuiThemeLayer {...props} />
    </AppRouterCacheProvider>
  )
}
