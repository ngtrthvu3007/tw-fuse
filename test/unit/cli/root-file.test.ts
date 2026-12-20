// The provider added to the app root: the shapes create-next-app and Vite write, and the ones left alone
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { wireEntry, wireLayout } from '../../../src/cli/root-file.ts'
import { NEXT_LAYOUT } from '../../helpers/next-layout.ts'

const FROM = '../tw-fuse/provider'
const plain = { from: FROM, atRequest: false, typed: true }

test("create-next-app's layout: import, suppressHydrationWarning, a <head> with ModeScript, FuseProvider", () => {
  const wired = wireLayout(NEXT_LAYOUT, plain)!
  const expected = NEXT_LAYOUT.replace(
    'import "./globals.css";\n',
    'import "./globals.css";\nimport { FuseProvider, ModeScript } from "../tw-fuse/provider";\n',
  )
    .replace('<html\n      lang', '<html\n      suppressHydrationWarning\n      lang')
    .replace(
      '      <body className="min-h-full flex flex-col">{children}</body>',
      [
        '      <head>',
        '        <ModeScript />',
        '      </head>',
        '      <body className="min-h-full flex flex-col"><FuseProvider>{children}</FuseProvider></body>',
      ].join('\n'),
    )
  assert.equal(wired, expected)
  assert.equal(wireLayout(wired, plain), null, 'never twice')
})

test('a layout with a <head> gets ModeScript first in it; one line, single quotes, no semicolons', () => {
  const layout = [
    "import './globals.css'",
    '',
    'export default function RootLayout({ children }) {',
    '  return (',
    '    <html lang="en" suppressHydrationWarning>',
    '      <head>',
    '        <link rel="icon" href="/icon.svg" />',
    '      </head>',
    '      <body>',
    '        {children}',
    '      </body>',
    '    </html>',
    '  )',
    '}',
    '',
  ].join('\n')
  assert.equal(
    wireLayout(layout, plain),
    layout
      .replace(
        "'./globals.css'",
        "'./globals.css'\nimport { FuseProvider, ModeScript } from '../tw-fuse/provider'",
      )
      .replace('<head>\n', '<head>\n        <ModeScript />\n')
      .replace('        {children}', '        <FuseProvider>{children}</FuseProvider>'),
  )
})

test('a layout on one line: <head> goes before <body>, the attribute after <html', () => {
  const layout =
    "import './globals.css'\nexport default ({ children }) => <html><body>{children}</body></html>\n"
  assert.equal(
    wireLayout(layout, plain),
    "import './globals.css'\nimport { FuseProvider, ModeScript } from '../tw-fuse/provider'\n" +
      'export default ({ children }) => <html suppressHydrationWarning><head><ModeScript /></head>' +
      '<body><FuseProvider>{children}</FuseProvider></body></html>\n',
  )
})

test('antd with cacheComponents: the provider renders at request time, typed in .tsx only', () => {
  const tsx = wireLayout(NEXT_LAYOUT, { ...plain, atRequest: true })!
  assert.match(
    tsx,
    /import \{ Suspense \} from "react";\nimport \{ connection \} from "next\/server";/,
  )
  assert.match(
    tsx,
    /async function AtRequest\(\{ children \}: \{ children: React\.ReactNode \}\) \{\n {2}await connection\(\);\n {2}return children;\n\}/,
  )
  assert.match(
    tsx,
    /<body className="min-h-full flex flex-col"><Suspense><AtRequest><FuseProvider>\{children\}<\/FuseProvider><\/AtRequest><\/Suspense><\/body>/,
  )
  const jsx = wireLayout(NEXT_LAYOUT, { ...plain, atRequest: true, typed: false })!
  assert.match(jsx, /async function AtRequest\(\{ children \}\) \{/)
})

test('a layout init does not know is left alone', () => {
  const shapes = {
    'already wired': NEXT_LAYOUT.replace(
      '{children}</body>',
      '<FuseProvider>{children}</FuseProvider></body>',
    ),
    'more than children in body': NEXT_LAYOUT.replace(
      '{children}</body>',
      '{children}<Footer /></body>',
    ),
    'self-closing head': NEXT_LAYOUT.replace('<body', '<head /><body'),
    'no html': 'import "./a.css";\nexport default ({ children }) => <body>{children}</body>\n',
    'no import': 'export default ({ children }) => <html><body>{children}</body></html>\n',
    'pages/_app': "import './a.css'\nexport default ({ Component }) => <Component />\n",
  }
  for (const [name, text] of Object.entries(shapes)) {
    assert.equal(wireLayout(text, plain), null, name)
  }
})

test("Vite's src/main.tsx: <App /> in FuseProvider, the import after the others", () => {
  const main = [
    "import { StrictMode } from 'react'",
    "import { createRoot } from 'react-dom/client'",
    "import './index.css'",
    "import App from './App.tsx'",
    '',
    "createRoot(document.getElementById('root')!).render(",
    '  <StrictMode>',
    '    <App />',
    '  </StrictMode>,',
    ')',
    '',
  ].join('\n')
  const wired = wireEntry(main, FROM)!
  assert.equal(
    wired,
    main
      .replace("'./App.tsx'", "'./App.tsx'\nimport { FuseProvider } from '../tw-fuse/provider'")
      .replace('    <App />', '    <FuseProvider>\n      <App />\n    </FuseProvider>'),
  )
  assert.equal(wireEntry(wired, FROM), null, 'never twice')

  const inline = "import App from './App'\nroot.render(<App />)\n"
  assert.equal(
    wireEntry(inline, FROM),
    "import App from './App'\nimport { FuseProvider } from '../tw-fuse/provider'\n" +
      'root.render(<FuseProvider><App /></FuseProvider>)\n',
  )
  assert.equal(wireEntry("import App from './App'\nrender(<Router />)\n", FROM), null)
})
