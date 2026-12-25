// antd's server render leaves out its token variables and dark component variables: prebuilt here
import { createRequire } from 'node:module'
import { join } from 'node:path'
import type { ThemeConfig } from 'antd'
import type { Mode } from '../../types.ts'
import { antdThemeConfig, type AntdTheme } from './theme-config.ts'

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
const VAR_REFERENCE = /var\((--ant-[\w-]+)/g
const RULE = /([^{}]+)\{([^{}]*)\}/g
const DECLARATION = /(--[\w-]+):([^;]+)/g
const COMPONENT_EXPORT = /^[A-Z]/

type Antd = typeof import('antd')
type Modules = {
  antd: Antd
  cssinjs: typeof import('@ant-design/cssinjs')
  react: typeof import('react')
  server: typeof import('react-dom/server')
  version: string
}
type Rules = Map<string, Map<string, string>>

const isCssValue = (value: unknown): value is string | number =>
  typeof value === 'string' || typeof value === 'number'

const cssValue = (name: string, value: string | number) =>
  typeof value === 'number' && !UNITLESS.has(name) ? `${value}px` : String(value)

function loadModules(projectDir: string): Modules {
  // antd's CommonJS build: its ES modules import each other without file extensions
  const load = createRequire(join(projectDir, 'package.json'))
  return {
    antd: load('antd'),
    cssinjs: load('@ant-design/cssinjs'),
    react: load('react'),
    server: load('react-dom/server'),
    version: load('antd/package.json').version,
  }
}

function modeConfig(theme: AntdTheme, mode: Mode, extensions: ThemeConfig | undefined, antd: Antd) {
  const base = mode === 'dark' ? antd.theme.darkAlgorithm : antd.theme.defaultAlgorithm
  const seed = antd.theme.defaultSeed
  return antdThemeConfig(theme[mode], extensions, {
    base,
    seed,
    map: antd.theme.defaultAlgorithm(seed),
  })
}

function globalVars(config: ThemeConfig, { antd, cssinjs }: Modules) {
  const entries = Object.entries(antd.theme.getDesignToken(config)).filter(
    (entry): entry is [string, string | number] => !IGNORE.has(entry[0]) && isCssValue(entry[1]),
  )

  return new Map(
    entries.map(([name, value]) => [cssinjs.token2CSSVar(name, PREFIX), cssValue(name, value)]),
  )
}

// Every exported component once, so the cache holds all their styles; warnings are not the user's
function renderAll(config: ThemeConfig, { antd, cssinjs, react, server }: Modules) {
  const cache = cssinjs.createCache()
  const components = Object.entries(antd).filter(([name]) => COMPONENT_EXPORT.test(name))
  const { error, warn } = console
  Object.assign(console, { error: () => {}, warn: () => {} })
  try {
    for (const [, component] of components) {
      const element = react.createElement(component as Parameters<typeof react.createElement>[0])
      const themed = react.createElement(antd.ConfigProvider, { theme: config }, element)
      try {
        server.renderToString(react.createElement(cssinjs.StyleProvider, { cache }, themed))
      } catch {
        // a component that cannot render without props adds no styles
      }
    }
  } finally {
    Object.assign(console, { error, warn })
  }

  return cache
}

function parseRules(css: string): Rules {
  const rules: Rules = new Map()
  for (const [, selector, body] of css.matchAll(RULE)) {
    rules.set(
      selector.trim(),
      new Map([...body.matchAll(DECLARATION)].map(([, name, value]) => [name, value.trim()])),
    )
  }

  return rules
}

function renderMode(
  theme: AntdTheme,
  mode: Mode,
  extensions: ThemeConfig | undefined,
  modules: Modules,
) {
  const config = modeConfig(theme, mode, extensions, modules.antd)
  const cache = renderAll(config, modules)
  const { extractStyle } = modules.cssinjs
  const styles = extractStyle(cache, { plain: true })

  return {
    key: config.cssVar?.key,
    global: globalVars(config, modules),
    components: parseRules(extractStyle(cache, { plain: true, types: ['cssVar'] })),
    referenced: new Set([...styles.matchAll(VAR_REFERENCE)].map(([, name]) => name)),
  }
}

const declarations = (entries: Iterable<[string, string]>, indent: string) =>
  [...entries].map(([name, value]) => `${indent}${name}: ${value};`).join('\n')

const changed = (light: Map<string, string> | undefined, dark: Map<string, string>) =>
  [...dark].filter(([name, value]) => light?.get(name) !== value)

function darkComponentRules(light: Rules, dark: Rules): string {
  return [...dark]
    .map(([selector, vars]) => [selector, changed(light.get(selector), vars)] as const)
    .filter(([, vars]) => vars.length)
    .map(
      ([selector, vars]) => `:root[data-mode=dark] ${selector} {\n${declarations(vars, '  ')}\n}`,
    )
    .join('\n')
}

export async function antdSsrCss(
  theme: AntdTheme,
  projectDir: string,
  extensions?: ThemeConfig,
): Promise<string> {
  const modules = loadModules(projectDir)
  const light = renderMode(theme, 'light', extensions, modules)
  const dark = renderMode(theme, 'dark', extensions, modules)
  // only what antd's styles read: about a third of its tokens are never used as variables
  const used = ([name]: [string, string]) => light.referenced.has(name) || dark.referenced.has(name)
  const darkGlobals = changed(light.global, dark.global).filter(used)

  return `
/* antd ${modules.version}: its token variables, prebuilt for server rendering (antd's server output leaves them out) */
@layer base {
  :root {
${declarations([...light.global].filter(used), '    ')}
  }
  :root[data-mode=dark] {
${declarations(darkGlobals, '    ')}
  }
}

/* antd hydrates with its light variables, outside every layer: the dark ones hold until it has corrected them */
:root[data-mode=dark][data-antd-hydrating] .${dark.key} {
${declarations(darkGlobals, '  ')}
}

/* antd's component variables in dark mode (its server output has light ones); outside every layer, like antd's own */
${darkComponentRules(light.components, dark.components)}
`
}
