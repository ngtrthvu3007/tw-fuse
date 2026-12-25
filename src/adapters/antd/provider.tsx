import {
  useDeferredValue,
  useLayoutEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import { StyleProvider } from '@ant-design/cssinjs'
import {
  ConfigProvider,
  theme as antdTheme,
  type ConfigProviderProps,
  type MappingAlgorithm,
  type ThemeConfig,
} from 'antd'

import { TokenProvider, readMode } from '../../runtime/index.ts'
import { useProviderMode } from '../../runtime/provider-mode.ts'
import type { Mode, Tokens } from '../../types.ts'
import { antdThemeConfig, type AntdTheme as AntdModes } from './theme-config.ts'

// which tokens antd derives from the seeds, read once
const DERIVED = {
  seed: antdTheme.defaultSeed,
  map: antdTheme.defaultAlgorithm(antdTheme.defaultSeed),
}

// antd has no switch of its own for the OS setting; jsdom has no matchMedia
const reducedMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
const watchReducedMotion = (onChange: () => void) => {
  reducedMotion()?.addEventListener('change', onChange)
  return () => reducedMotion()?.removeEventListener('change', onChange)
}
const useReducedMotion = () =>
  useSyncExternalStore(
    watchReducedMotion,
    () => reducedMotion()?.matches ?? false,
    () => false,
  )

export type FuseOptions = Omit<ConfigProviderProps, 'theme' | 'children'> & {
  algorithm?: MappingAlgorithm[]
}

export type FuseProviderProps = {
  theme: AntdModes
  extensions?: ThemeConfig
  tokens: Record<Mode, Tokens>
  /** unused: StyleProvider puts antd's CSS in @layer antd, and tw-fuse.css declares the order */
  layers?: string
  options?: FuseOptions
  children: ReactNode
}

export function AntdTheme({ theme, extensions, tokens, options, children }: FuseProviderProps) {
  // the resolved mode only: switching light ↔ system with the same colours re-renders nothing
  const resolvedMode = useProviderMode()
  // until the server's light is corrected, the prebuilt dark variables (ssr.ts) win over antd's light ones
  useLayoutEffect(() => {
    document.documentElement.toggleAttribute('data-antd-hydrating', resolvedMode !== readMode())
  }, [resolvedMode])
  // deferred: see useProviderMode
  const reduced = useDeferredValue(useReducedMotion())
  const { algorithm: extra, ...configProps } = options ?? {}
  // antd compares the theme by reference: a new object would re-render every component
  const config = useMemo(() => {
    // undefined animates like antd's default, true. But antd adds its motion providers once the token
    // is not true: they have to be there from the first render, or adding them remounts the page
    const motion = reduced ? false : undefined
    // the user's extensions.token.motion wins
    const theirs = { ...extensions, token: { motion, ...extensions?.token } }
    return antdThemeConfig(theme[resolvedMode], theirs, {
      base: resolvedMode === 'dark' ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
      extra,
      ...DERIVED,
    })
  }, [theme, extensions, resolvedMode, extra, reduced])

  return (
    <ConfigProvider {...configProps} theme={config}>
      <TokenProvider tokens={tokens}>{children}</TokenProvider>
    </ConfigProvider>
  )
}

export function FuseProvider(props: FuseProviderProps) {
  return (
    <StyleProvider layer>
      <AntdTheme {...props} />
    </StyleProvider>
  )
}
