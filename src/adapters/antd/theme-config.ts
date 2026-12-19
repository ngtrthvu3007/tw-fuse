// The server-render CSS is built from this ThemeConfig too, so both follow the same precedence
import type { MappingAlgorithm, ThemeConfig } from 'antd'
import type { Mode } from '../../types.ts'

type Values = Record<string, string | number | boolean>
type AntdModeTheme = { token: Values; components: Record<string, Values> }
export type AntdTheme = Record<Mode, AntdModeTheme>

// A fixed key: the prebuilt dark component variables are written for `.fuse.ant-<component>`
const CSS_VAR_KEY = 'fuse'

// A token set nearer the component (extensions, a nested provider) wins, and what antd derives too
function ownedTokens(token: Values, given: object, seeds: object): Values {
  const givenValues = new Map(Object.entries(given))
  const changed = Object.keys(token).filter(
    key => givenValues.has(key) && givenValues.get(key) !== token[key],
  )
  const replaced = (key: string) =>
    changed.some(name => key === name || (name in seeds && key.startsWith(name)))

  return Object.fromEntries(Object.entries(token).filter(([key]) => !replaced(key)))
}

// Runs last: darkAlgorithm (and any extra) re-derive the map tokens from the seed, ours go back on
const fuseAlgorithm =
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

// Map tokens come from fuseAlgorithm: antd pins whatever token holds, for nested providers too.
// Seeds and alias tokens go in token: the algorithms derive from seeds, and aliases come after them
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
