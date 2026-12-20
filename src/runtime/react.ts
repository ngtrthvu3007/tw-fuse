import {
  createContext,
  createElement,
  useContext,
  useLayoutEffect,
  useReducer,
  useSyncExternalStore,
  type ReactNode,
} from 'react'

import type { Mode, Tokens } from '../types.ts'
import {
  getChoice,
  readMode,
  setMode,
  subscribeChoice,
  subscribeMode,
  type ModeChoice,
} from './mode-store.ts'

export {
  MODE_STORAGE_KEY,
  readMode,
  setDefaultMode,
  setMode,
  type ModeChoice,
} from './mode-store.ts'

/** Augmented by the generated theme.ts with the project's own token type. */
export interface Register {}
export type RegisteredTokens = Register extends { tokens: infer Registered } ? Registered : Tokens

type CssVars<Colors> = {
  [Name in keyof Colors]: Colors[Name] extends string
    ? string
    : { [Key in keyof Colors[Name]]: string }
}

export type CssVarTree = {
  color: CssVars<RegisteredTokens extends { color: infer Colors } ? Colors : Tokens['color']>
  /** tw-fuse.css zeroes the duration under prefers-reduced-motion */
  motion: { duration: string; easing: string }
}

// The server renders light, the client corrects after hydration; inside <Suspense> React may paint
// before that (a light flash), so a layout effect re-renders first
export function useResolvedMode(): Mode {
  const mode = useSyncExternalStore(subscribeMode, readMode, () => 'light' as const)
  const [, rerender] = useReducer((count: number) => count + 1, 0)
  useLayoutEffect(() => (readMode() === mode ? undefined : rerender()), [mode])
  return mode
}

export function useTheme(): { mode: ModeChoice; resolvedMode: Mode; setMode: typeof setMode } {
  const mode = useSyncExternalStore(subscribeChoice, getChoice, () => 'system' as const)
  return { mode, resolvedMode: useResolvedMode(), setMode }
}

const TokenContext = createContext<Record<Mode, Tokens> | null>(null)

export function TokenProvider({
  tokens,
  children,
}: {
  tokens: Record<Mode, Tokens>
  children: ReactNode
}) {
  return createElement(TokenContext.Provider, { value: tokens }, children)
}

// Same rule as core/css.ts, repeated: run-time code may not import build-time code
const UPPERCASE_LETTER = /[A-Z]/g
const toKebabCase = (key: string) =>
  key.replace(UPPERCASE_LETTER, letter => `-${letter.toLowerCase()}`)

function cssVarsOf(color: Tokens['color']): CssVarTree {
  const vars = Object.fromEntries(
    Object.entries(color).map(([name, value]) => [
      name,
      typeof value === 'string'
        ? `var(--fuse-${toKebabCase(name)})`
        : Object.fromEntries(
            Object.keys(value).map(key => [
              key,
              `var(--fuse-${key === 'DEFAULT' ? name : `${name}-${toKebabCase(key)}`})`,
            ]),
          ),
    ]),
  )

  const motion = { duration: 'var(--fuse-duration)', easing: 'var(--fuse-easing)' }
  return { color: vars, motion } as CssVarTree
}

type TokenResult = RegisteredTokens & { cssVar: CssVarTree }
// one object per mode, so it can sit in an effect's dependencies
const results = new WeakMap<Tokens, TokenResult>()

export function useToken(): TokenResult {
  const tokens = useContext(TokenContext)
  const resolvedMode = useResolvedMode()
  if (!tokens) {
    throw new Error('useToken() must be used inside <FuseProvider>')
  }

  const current = tokens[resolvedMode]
  let result = results.get(current)
  if (!result) {
    result = { ...(current as RegisteredTokens & Tokens), cssVar: cssVarsOf(current.color) }
    results.set(current, result)
  }

  return result
}
