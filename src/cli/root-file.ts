// init adds the provider to the app root by text edits on the shapes create-next-app and Vite
// write; any other shape gives null, and the edit stays a next step
const IMPORT = /^import\b[^;]*?(['"])[^'"\n]+\1(;?)[ \t]*$/gm
const HTML = /<html(?=[\s>])(\s*)/
const HEAD_TAG = /<head[\s>/]/
const HEAD = /<head(?:\s[^>/]*)?>(\s*)/
const BEFORE_BODY = /(\n[ \t]*)?<body(?=[\s>])/
const CHILDREN = /(<body(?:\s[^>]*)?>\s*)\{children\}(\s*<\/body>)/
const APP_LINE = /^([ \t]*)<App\s*\/>(,?)[ \t]*$/m
const APP = /<App\s*\/>/

type Style = { quote: string; semi: string }

const once = (text: string, pattern: RegExp) =>
  [...text.matchAll(new RegExp(pattern, 'g'))].length === 1

// Lines after the last import, in the file's quotes and semicolons; null without an import
function afterImports(text: string, lines: (style: Style) => string[]): string | null {
  const last = [...text.matchAll(IMPORT)].at(-1)
  if (!last) {
    return null
  }

  const end = last.index + last[0].length
  const added = lines({ quote: last[1], semi: last[2] })

  return `${text.slice(0, end)}${added.map(line => `\n${line}`).join('')}${text.slice(end)}`
}

const importLine = (names: string, from: string, { quote, semi }: Style) =>
  `import ${names} from ${quote}${from}${quote}${semi}`

const atRequestLines = (style: Style, typed: boolean) => [
  importLine('{ Suspense }', 'react', style),
  importLine('{ connection }', 'next/server', style),
  '',
  '// next build refuses antd under cacheComponents unless it renders at request time',
  `async function AtRequest({ children }${typed ? ': { children: React.ReactNode }' : ''}) {`,
  `  await connection()${style.semi}`,
  `  return children${style.semi}`,
  '}',
]

// ModeScript sets the mode on <html> before React hydrates, hence suppressHydrationWarning
function addModeScript(text: string): string {
  const html = text.includes('suppressHydrationWarning')
    ? text
    : text.replace(HTML, (_, space: string) =>
        space ? `<html${space}suppressHydrationWarning${space}` : '<html suppressHydrationWarning',
      )
  if (HEAD_TAG.test(html)) {
    return html.replace(HEAD, (tag, space: string) => `${tag}<ModeScript />${space}`)
  }

  return html.replace(BEFORE_BODY, (_, line = '') =>
    line
      ? `${line}<head>${line}  <ModeScript />${line}</head>${line}<body`
      : '<head><ModeScript /></head><body',
  )
}

/** Next.js app/layout: ModeScript in <head>, the body's {children} in FuseProvider. */
export function wireLayout(
  text: string,
  { from, atRequest, typed }: { from: string; atRequest: boolean; typed: boolean },
): string | null {
  const headKnown = !HEAD_TAG.test(text) || HEAD.test(text)
  if (!once(text, /<html(?=[\s>])/) || !once(text, /<body(?=[\s>])/) || !headKnown) {
    return null
  }

  if (!CHILDREN.test(text) || text.includes('FuseProvider')) {
    return null
  }

  const provider = '<FuseProvider>{children}</FuseProvider>'
  const wrap = atRequest ? `<Suspense><AtRequest>${provider}</AtRequest></Suspense>` : provider
  const wired = addModeScript(text).replace(CHILDREN, (_, open, close) => open + wrap + close)

  return afterImports(wired, style => [
    importLine('{ FuseProvider, ModeScript }', from, style),
    ...(atRequest ? atRequestLines(style, typed) : []),
  ])
}

/** Vite's src/main: the one <App /> in FuseProvider. */
export function wireEntry(text: string, from: string): string | null {
  if (!once(text, APP) || text.includes('FuseProvider')) {
    return null
  }

  const wired = APP_LINE.test(text)
    ? text.replace(APP_LINE, (_, indent: string, comma: string) =>
        [`${indent}<FuseProvider>`, `${indent}  <App />`, `${indent}</FuseProvider>${comma}`].join(
          '\n',
        ),
      )
    : text.replace(APP, '<FuseProvider><App /></FuseProvider>')

  return afterImports(wired, style => [importLine('{ FuseProvider }', from, style)])
}
