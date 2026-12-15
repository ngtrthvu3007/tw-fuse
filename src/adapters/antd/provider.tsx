import type { ReactNode } from 'react'
import { StyleProvider } from '@ant-design/cssinjs'
import {
  ConfigProvider,
  theme as antdTheme,
  type ConfigProviderProps,
  type ThemeConfig,
} from 'antd'

import { TokenProvider, useTheme } from '../../runtime/index.ts'
import type { Mode, Tokens } from '../../types.ts'

type AntdToken = NonNullable<ThemeConfig['token']>
type Algorithm = Extract<NonNullable<ThemeConfig['algorithm']>, (...args: never[]) => unknown>

export type FuseOptions = Omit<ConfigProviderProps, 'theme' | 'children'> & {
  algorithm?: Algorithm[]
}

export type FuseProviderProps = {
  theme: Record<Mode, AntdToken>
  extensions?: ThemeConfig
  tokens: Record<Mode, Tokens>
  /** the @layer statement; antd's StyleProvider puts its CSS in @layer antd without it */
  layers?: string
  options?: FuseOptions
  children: ReactNode
}

export function AntdTheme({ theme, extensions, tokens, options, children }: FuseProviderProps) {
  const { resolvedMode } = useTheme()
  const token = theme[resolvedMode]
  const base = resolvedMode === 'dark' ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm
  const { algorithm: extra = [], ...configProps } = options ?? {}
  // ours runs last: darkAlgorithm (and any extra) re-derive the map tokens from the seed, we put
  // ours back
  const ours: Algorithm = (seed, map) => ({ ...(map ?? base(seed)), ...token })

  return (
    <ConfigProvider
      {...configProps}
      theme={{
        ...extensions,
        algorithm: [base, ...extra, ours],
        token: { ...extensions?.token, ...token },
      }}
    >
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
