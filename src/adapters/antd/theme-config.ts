// The ThemeConfig the provider hands to ConfigProvider; the server-render CSS is built from the same
// one, so both follow the same precedence
import type { MappingAlgorithm, ThemeConfig } from 'antd'
import type { Mode } from '../../types.ts'

type Values = Record<string, string | number>
export type AntdModeTheme = { token: Values; components: Record<string, Values> }
export type AntdTheme = Record<Mode, AntdModeTheme>

// A fixed key: the prebuilt dark component variables are written for `.fuse.ant-<component>`
export const CSS_VAR_KEY = 'fuse'

// A token set closer to the component (extensions, a nested ConfigProvider) wins, and for a seed so
// do the tokens antd derives from it: colorPrimary set there drops ours for colorPrimaryHover too
export function ownedTokens(token: Values, given: object, seeds: object): Values {
  const givenValues = new Map(Object.entries(given))
  const changed = Object.keys(token).filter(
    key => givenValues.has(key) && givenValues.get(key) !== token[key],
  )
  const replaced = (key: string) =>
    changed.some(name => key === name || (name in seeds && key.startsWith(name)))

  return Object.fromEntries(Object.entries(token).filter(([key]) => !replaced(key)))
}

// Runs last: darkAlgorithm (and any extra) re-derive the map tokens from the seed, ours go back on
export const fuseAlgorithm =
  (base: MappingAlgorithm, token: Values, seeds: object): MappingAlgorithm =>
  (given, map) => ({ ...(map ?? base(given)), ...ownedTokens(token, given, seeds) })

function mergeComponents(ours: Record<string, Values>, theirs: ThemeConfig['components']) {
  const merged: Record<string, object> = { ...ours }
  for (const [name, values] of Object.entries(theirs ?? {})) {
    merged[name] = { ...ours[name], ...values }
  }

  return merged as ThemeConfig['components']
}

type Algorithms = {
  base: MappingAlgorithm
  extra?: MappingAlgorithm[]
  /** antd's theme.defaultSeed, and defaultAlgorithm's output for it: which tokens are derived */
  seed: object
  map: object
}

// A map token (derived from the seeds by the algorithms) comes from fuseAlgorithm: antd pins whatever
// token holds, for nested providers too. Seeds go in token so the algorithms derive from them, and
// alias tokens too, because antd computes those after the algorithms
export function antdThemeConfig(
  theme: AntdModeTheme,
  extensions: ThemeConfig | undefined,
  { base, extra = [], seed, map }: Algorithms,
): ThemeConfig {
  const pinned = Object.entries(theme.token).filter(([key]) => key in seed || !(key in map))

  return {
    ...extensions,
    algorithm: [base, ...extra, fuseAlgorithm(base, theme.token, seed)],
    token: { ...Object.fromEntries(pinned), ...extensions?.token },
    components: mergeComponents(theme.components, extensions?.components),
    cssVar: { key: CSS_VAR_KEY, ...extensions?.cssVar },
  }
}
