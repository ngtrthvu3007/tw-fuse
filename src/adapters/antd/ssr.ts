// antd's server render leaves out its token variables: prebuilt here, importing antd from the
// project
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import type { Mode } from '../../types.ts'

// copied from antd/es/theme/useToken; a test compares them with antd's
export const UNITLESS = new Set([
  'lineHeight',
  'lineHeightSM',
  'lineHeightLG',
  'lineHeightHeading1',
  'lineHeightHeading2',
  'lineHeightHeading3',
  'lineHeightHeading4',
  'lineHeightHeading5',
  'opacityLoading',
  'fontWeightStrong',
  'zIndexPopupBase',
  'zIndexBase',
  'opacityImage',
])

export const IGNORE = new Set(['motionBase', 'motionUnit'])
const PREFIX = 'ant'

type AntdTheme = Record<Mode, Record<string, string | number>>
type AntdModules = {
  antdTheme: typeof import('antd')['theme']
  token2CSSVar: typeof import('@ant-design/cssinjs')['token2CSSVar']
}

const isCssValue = (value: unknown): value is string | number =>
  typeof value === 'string' || typeof value === 'number'

const cssValue = (name: string, value: string | number) =>
  typeof value === 'number' && !UNITLESS.has(name) ? `${value}px` : String(value)

function modeVars(theme: AntdTheme, mode: Mode, { antdTheme, token2CSSVar }: AntdModules) {
  const token = theme[mode]
  const base = mode === 'dark' ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm
  // the same algorithm chain as the provider: ours last puts the primary slots back
  const ours: typeof base = (seed, map) => ({ ...(map ?? base(seed)), ...token })

  const design = antdTheme.getDesignToken({ algorithm: [base, ours], token })
  const entries = Object.entries(design).filter(
    (entry): entry is [string, string | number] => !IGNORE.has(entry[0]) && isCssValue(entry[1]),
  )

  return new Map(
    entries.map(([name, value]) => [token2CSSVar(name, PREFIX), cssValue(name, value)]),
  )
}

const declarations = (entries: Iterable<[string, string]>) =>
  [...entries].map(([name, value]) => `    ${name}: ${value};`).join('\n')

export async function antdSsrCss(theme: AntdTheme, projectDir: string): Promise<string> {
  const require = createRequire(join(projectDir, 'package.json'))
  const load = async <Module>(name: string): Promise<Module> =>
    import(pathToFileURL(require.resolve(name)).href)
  const { theme: antdTheme } = await load<typeof import('antd')>('antd')
  const { token2CSSVar } = await load<typeof import('@ant-design/cssinjs')>('@ant-design/cssinjs')

  const modules = { antdTheme, token2CSSVar }
  const light = modeVars(theme, 'light', modules)
  const dark = [...modeVars(theme, 'dark', modules)].filter(
    ([name, value]) => light.get(name) !== value,
  )

  return `
/* antd's token variables, prebuilt for server rendering (antd's server output leaves them out) */
@layer base {
  :root {
${declarations(light)}
  }
  :root[data-mode=dark] {
${declarations(dark)}
  }
}
`
}
