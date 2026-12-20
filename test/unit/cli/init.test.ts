// init against a fake project: checks, config, install, generate, the CSS entry, the provider step
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { init } from '../../../src/cli/index.ts'
import { VERSION } from '../../../src/cli/generate.ts'
import { fakeAdapter } from '../../helpers/fake-adapter.ts'
import { fakeContext, type FakeOptions } from '../../helpers/fake-context.ts'
import { NEXT_LAYOUT } from '../../helpers/next-layout.ts'

const CSS_ENTRY = '/app/src/index.css'
const PLAIN_CSS = '@import "tailwindcss";\n\nbody { margin: 0 }\n'
const CONFIG = '/app/tw-fuse.config.ts'

function setup(opts: FakeOptions & { css?: Record<string, string> } = {}) {
  const css = opts.css ?? { [CSS_ENTRY]: PLAIN_CSS }
  return fakeContext({ ...opts, files: { ...css, ...opts.files } })
}

test('init sets everything up: config, install, generated files, the CSS entry, then the provider step', async () => {
  const p = setup({ files: { '/app/src/main.tsx': '// root' } })
  assert.equal(await init(p.dir, p.ctx, { library: 'antd', primary: 'indigo' }), 0)
  assert.match(p.files.get(CONFIG)!, /library: 'antd'/)
  assert.match(p.files.get(CONFIG)!, /primary: 'indigo'/)
  assert.ok(p.text().includes(`npm install antd@^6 @ant-design/cssinjs@^2 tw-fuse@^${VERSION}`))
  assert.deepEqual(p.runs, [])
  assert.ok(p.files.has('/app/tw-fuse/theme.ts'))
  assert.equal(p.files.get(CSS_ENTRY), '@import "../tw-fuse/tw-fuse.css";\n\nbody { margin: 0 }\n')
  assert.match(p.text(), /✔ src\/index\.css +imports \.\.\/tw-fuse\/tw-fuse\.css\n/)
  assert.match(p.text(), /src\/main\.tsx/)
  assert.match(p.text(), /import \{ FuseProvider \} from '\.\.\/tw-fuse\/provider'/)
  assert.doesNotMatch(p.text(), /Add once/)
  assert.doesNotMatch(p.text(), /not installed/)
})

test('tw-fuse already in package.json is not installed again', async () => {
  const p = setup({ deps: { tailwindcss: '^4.3.5', 'tw-fuse': '^0.1.0' } })
  assert.equal(await init(p.dir, p.ctx, { library: 'mui' }), 0)
  assert.match(
    p.text(),
    /npm install @mui\/material@\^9\.1 @emotion\/react@\^11 @emotion\/styled@\^11\n/,
  )
  assert.doesNotMatch(p.text(), /tw-fuse@/)
})

test('Tailwind installed but not in package.json stops before anything is written', async () => {
  const p = setup({ deps: { react: '^19' } })
  assert.equal(await init(p.dir, p.ctx, { library: 'antd' }), 1)
  assert.match(p.text(), /tailwindcss is not in package\.json/)
  assert.equal(p.files.get(CONFIG), undefined)
})

test('no CSS file imports tailwindcss: stop and say Tailwind is not set up', async () => {
  const p = setup({ css: { '/app/src/index.css': 'body { margin: 0 }\n' } })
  assert.equal(await init(p.dir, p.ctx, { library: 'antd' }), 1)
  assert.match(p.text(), /no CSS file imports tailwindcss/)
  assert.match(p.text(), /tailwindcss\.com\/docs\/installation/)
  assert.equal(p.files.get(CONFIG), undefined)
})

test('several CSS entries: stop without a terminal, --css picks one, a terminal asks', async () => {
  const css = { '/app/src/a.css': PLAIN_CSS, '/app/src/b.css': PLAIN_CSS }
  const noTerminal = setup({ css, io: { isTTY: false } })
  assert.equal(await init(noTerminal.dir, noTerminal.ctx, { library: 'antd' }), 1)
  assert.match(noTerminal.text(), /src\/a\.css, src\/b\.css: pass --css <path>/)
  assert.equal(noTerminal.files.get(CONFIG), undefined)

  const flag = setup({ css })
  assert.equal(await init(flag.dir, flag.ctx, { library: 'antd', css: 'src/b.css' }), 0)
  assert.match(flag.files.get('/app/src/b.css')!, /tw-fuse\.css/)
  assert.equal(flag.files.get('/app/src/a.css'), PLAIN_CSS)

  const asked = setup({ css, answers: ['src/b.css'] })
  assert.equal(await init(asked.dir, asked.ctx, { library: 'antd' }), 0)
  assert.match(asked.files.get('/app/src/b.css')!, /tw-fuse\.css/)
})

test('--css that is not a CSS entry stops', async () => {
  const p = setup()
  assert.equal(await init(p.dir, p.ctx, { library: 'antd', css: 'src/missing.css' }), 1)
  assert.match(p.text(), /src\/missing\.css does not import tailwindcss/)
})

test('an import with options is left alone, and init says why instead of asking to replace it', async () => {
  const css = { [CSS_ENTRY]: '@import "tailwindcss" prefix(tw);\n' }
  const p = setup({ css })
  assert.equal(await init(p.dir, p.ctx, { library: 'antd' }), 0)
  assert.equal(p.files.get(CSS_ENTRY), '@import "tailwindcss" prefix(tw);\n')
  assert.match(
    p.text(),
    /src\/index\.css {2}@import "tailwindcss" prefix\(tw\); has options tw-fuse does not support yet/,
  )
  assert.doesNotMatch(p.text(), /replace @import "tailwindcss" prefix/)
})

test('an existing config is refused and the CSS entry stays as it is', async () => {
  const p = setup({ config: { library: 'antd' } })
  assert.equal(await init(p.dir, p.ctx, { library: 'antd' }), 1)
  assert.match(p.text(), /already exists/)
  assert.equal(p.files.get(CSS_ENTRY), PLAIN_CSS)
})

test('the provider step names the import path from a Next.js app/layout.tsx', async () => {
  const p = setup({
    css: { '/app/app/globals.css': PLAIN_CSS },
    files: { '/app/app/layout.tsx': '// root' },
  })
  assert.equal(await init(p.dir, p.ctx, { library: 'antd' }), 0)
  assert.match(p.files.get('/app/app/globals.css')!, /@import "\.\.\/tw-fuse\/tw-fuse\.css";/)
  assert.match(p.text(), /app\/layout\.tsx/)
  assert.match(p.text(), /from '\.\.\/tw-fuse\/provider'/)
})

test('with no known root file the provider step names outDir', async () => {
  const p = setup()
  assert.equal(await init(p.dir, p.ctx, { library: 'antd' }), 0)
  assert.match(p.text(), /from '<path to>\/tw-fuse\/provider'/)
})

test('no terminal and no --library stops and asks for --library', async () => {
  const p = setup({ io: { isTTY: false } })
  assert.equal(await init(p.dir, p.ctx, {}), 1)
  assert.match(p.text(), /--library/)
})

test('a terminal is asked for the library and the primary colour; Enter keeps blue', async () => {
  const p = setup({ answers: ['antd'] })
  assert.equal(await init(p.dir, p.ctx, {}), 0)
  assert.match(p.files.get(CONFIG)!, /library: 'antd'/)
  assert.match(p.files.get(CONFIG)!, /primary: 'blue'/)
})

test('no terminal takes the default primary', async () => {
  const p = setup({ io: { isTTY: false } })
  assert.equal(await init(p.dir, p.ctx, { library: 'antd' }), 0)
  assert.match(p.files.get(CONFIG)!, /primary: 'blue'/)
})

test('init stops on an old Tailwind, an unknown library or a primary that is not a palette', async () => {
  const old = setup({ tailwind: '3.4.1' })
  assert.equal(await init(old.dir, old.ctx, { library: 'antd' }), 1)
  const unknown = setup()
  assert.equal(await init(unknown.dir, unknown.ctx, { library: 'bootstrap' }), 1)
  assert.match(unknown.text(), /library must be one of antd, mui, mantine, chakra/)
  const badPrimary = setup()
  assert.equal(await init(badPrimary.dir, badPrimary.ctx, { library: 'antd', primary: 'indgo' }), 1)
  assert.match(badPrimary.text(), /'indgo' is not a Tailwind palette/)
  assert.equal(badPrimary.files.get(CONFIG), undefined)
  assert.equal(badPrimary.files.get(CSS_ENTRY), PLAIN_CSS)
})

test('a failing install is reported, init still finishes and returns its exit code', async () => {
  const p = setup({ io: { install: true, yes: true, run: async () => 2 } })
  assert.equal(await init(p.dir, p.ctx, { library: 'antd' }), 2)
  assert.ok(p.files.has(join(p.dir, 'tw-fuse', 'theme.ts')))
  assert.match(p.files.get(CSS_ENTRY)!, /tw-fuse\.css/)
  assert.match(p.text(), /"npm install antd@\^6 .*" failed \(exit 2\)/)
  assert.match(p.text(), /Next steps\n {2}1\. npm install antd@\^6/)
})

test('when generate fails after the config is written, init prints every step left', async () => {
  const { adapter } = fakeAdapter()
  // a Next.js app, and a library without a Next.js entry
  const p = setup({ deps: { tailwindcss: '^4.3.5', next: '^16' } })
  const ctx = { ...p.ctx, adapters: { ...p.ctx.adapters, fifth: adapter } }
  assert.equal(await init(p.dir, ctx, { library: 'fifth' }), 1)
  assert.equal(p.files.get(CSS_ENTRY), PLAIN_CSS)
  assert.match(p.text(), /Fix the errors above, then run npx tw-fuse generate/)
  assert.match(
    p.text(),
    /In src\/index\.css, replace @import "tailwindcss"; with @import "\.\.\/tw-fuse\/tw-fuse\.css";/,
  )
  assert.match(p.text(), /<FuseProvider>/)
})

test('the written config loads where tw-fuse is not installed yet (npx, --no-install)', async t => {
  const p = setup()
  assert.equal(await init(p.dir, p.ctx, { library: 'antd', primary: 'teal' }), 0)
  const folder = mkdtempSync(join(tmpdir(), 'tw-fuse-config-'))
  t.after(() => rmSync(folder, { recursive: true, force: true }))
  const file = join(folder, 'tw-fuse.config.ts')
  writeFileSync(file, p.files.get(CONFIG)!)
  const loaded = await import(pathToFileURL(file).href)
  const colors = { success: 'green', warning: 'amber', info: 'sky' }
  assert.deepEqual(loaded.default, { library: 'antd', theme: { primary: 'teal', colors } })
})

test('a Next.js app gets ssr next and the Next.js companion packages', async () => {
  const p = setup({
    deps: { tailwindcss: '^4.3.5', next: '^16' },
    css: { '/app/app/globals.css': PLAIN_CSS },
    files: { '/app/app/layout.tsx': '// root' },
  })
  assert.equal(await init(p.dir, p.ctx, { library: 'mui' }), 0)
  assert.match(p.files.get(CONFIG)!, /ssr: 'next'/)
  assert.match(p.text(), /@mui\/material-nextjs@\^9/)
  assert.match(p.files.get('/app/tw-fuse/provider.tsx')!, /tw-fuse\/mui\/next/)
})

test('a cancelled prompt (Ctrl+C) stops init before anything is written', async () => {
  const css = { '/app/src/a.css': PLAIN_CSS, '/app/src/b.css': PLAIN_CSS }
  for (const flags of [
    { library: 'antd' },
    { css: 'src/a.css' },
    { library: 'antd', css: 'src/a.css' },
  ]) {
    const p = setup({ css, io: { select: async () => null } })
    assert.equal(await init(p.dir, p.ctx, flags), 1)
    assert.equal(p.files.get(CONFIG), undefined)
    assert.equal(p.files.get('/app/src/a.css'), PLAIN_CSS)
  }
})

test('the primary can be your own hex colour, asked again until it is one', async () => {
  const p = setup({ answers: ['antd', 'my own colour (#hex)', 'green-ish', '#32a885'] })
  assert.equal(await init(p.dir, p.ctx, {}), 0)
  assert.match(p.text(), /'green-ish' is not a #hex colour/)
  assert.match(p.files.get(CONFIG)!, /primary: '#32a885'/)
  assert.match(p.text(), /primary +your colour #32a885 +step 700 \+ white/)
  assert.match(p.text(), /note: primary uses step 700 in light: step 500 is under 4\.5:1/)
  const wrong = setup({ answers: ['antd', 'my own colour (#hex)', 'x', 'y', 'z'] })
  assert.equal(await init(wrong.dir, wrong.ctx, {}), 1)
  assert.match(wrong.text(), /✖ no colour picked: pass --primary <palette or #hex>/)
  assert.equal(wrong.files.get(CONFIG), undefined)
})

test('--primary takes a hex colour too', async () => {
  const p = setup()
  assert.equal(await init(p.dir, p.ctx, { library: 'mui', primary: '#32a885' }), 0)
  assert.match(p.files.get(CONFIG)!, /primary: '#32a885'/)
})

// what create-next-app writes into app/globals.css
const NEXT_GLOBALS = `@import "tailwindcss";

:root {
  --background: #ffffff;
  --foreground: #171717;
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --font-sans: var(--font-geist-sans);
}

@media (prefers-color-scheme: dark) {
  :root {
    --background: #0a0a0a;
  }
}

body {
  background: var(--background);
  color: var(--foreground);
  font-family: Arial, Helvetica, sans-serif;
}
`

test('a Next.js app, CSS removal declined: the last step adds ModeScript and suppressHydrationWarning, and names the CSS that fights tw-fuse', async () => {
  const p = setup({
    deps: { tailwindcss: '^4.3.5', next: '^16' },
    css: { '/app/app/globals.css': NEXT_GLOBALS },
    files: { '/app/app/layout.tsx': '// root' },
    answers: ['n'],
  })
  // mui: antd's server-render prebuild needs a real antd install
  assert.equal(await init(p.dir, p.ctx, { library: 'mui', primary: 'blue' }), 0)
  assert.match(p.text(), /import \{ FuseProvider, ModeScript \} from '\.\.\/tw-fuse\/provider'/)
  assert.match(p.text(), /<html suppressHydrationWarning>/)
  assert.match(p.text(), /<head><ModeScript \/><\/head>/)
  for (const rule of [
    '--color-background',
    '--color-foreground',
    '--font-sans',
    '@media (prefers-color-scheme: dark)',
    'body',
  ]) {
    const warned = p
      .text()
      .split('\n')
      .filter(line => line.startsWith('  ! app/globals.css:'))
    assert.ok(
      warned.some(line => line.includes(`  ${rule} `)),
      rule,
    )
  }
  assert.equal(
    p.files.get('/app/app/globals.css')!.includes('--font-sans'),
    true,
    'nothing is deleted',
  )
})

test('with cacheComponents, the last step renders antd at request time; other libraries need nothing', async () => {
  const nextApp = (nextConfig: string) =>
    setup({
      deps: { tailwindcss: '^4.3.5', next: '^16' },
      files: { '/app/app/layout.tsx': '// root', '/app/next.config.ts': nextConfig },
    })
  const on = 'export default {\n  cacheComponents: true,\n}\n'
  const antd = nextApp(on)
  await init(antd.dir, antd.ctx, { library: 'antd' })
  assert.match(antd.text(), /await connection\(\)/)
  assert.match(antd.text(), /<Suspense><AtRequest><FuseProvider>/)

  const cases = [
    { library: 'mui', config: on },
    { library: 'antd', config: 'export default {\n  // cacheComponents: true,\n}\n' },
    { library: 'antd', config: 'export default { cacheComponents: false }\n' },
  ]
  for (const { library, config } of cases) {
    const p = nextApp(config)
    await init(p.dir, p.ctx, { library })
    assert.doesNotMatch(p.text(), /connection\(\)/, `${library} ${config}`)
  }
})

test("the Vite template's :root colours and heading rules are named too; variables alone are not", async () => {
  const css = (rules: string) => ({ '/app/src/index.css': `@import "tailwindcss";\n${rules}` })
  const vite = setup({
    css: css(
      ':root {\n  --text: #666;\n  color: var(--text);\n}\nh1,\nh2 {\n  color: #08060d;\n}\n',
    ),
  })
  await init(vite.dir, vite.ctx, { library: 'mantine' })
  assert.match(vite.text(), /! src\/index\.css:2 {2}:root sets/)
  assert.match(vite.text(), /! src\/index\.css:6 {2}h1 … h6 set/)

  const fine = setup({
    css: css(':root {\n  --text-color: #666;\n  --background: #fff;\n}\nh1 {\n  margin: 0;\n}\n'),
  })
  await init(fine.dir, fine.ctx, { library: 'mantine' })
  assert.doesNotMatch(fine.text(), /! src\/index\.css/)
})

test('a body rule without colours or fonts is not a conflict', async () => {
  const p = setup()
  assert.equal(await init(p.dir, p.ctx, { library: 'antd' }), 0)
  assert.doesNotMatch(p.text(), /! src\/index\.css: body/)
})

test('the config init writes names the status colours, so warning and success text is readable', async () => {
  const p = setup()
  assert.equal(await init(p.dir, p.ctx, { library: 'antd', primary: 'indigo' }), 0)
  assert.match(
    p.files.get('/app/tw-fuse.config.ts')!,
    /primary: 'indigo',\n {4}colors: \{ success: 'green', warning: 'amber', info: 'sky' \},/,
  )
  assert.match(p.files.get('/app/tw-fuse/tw-fuse.css')!, /--fuse-warning-subtle/)
})

test('output: the theme, what init did, its warnings and numbered next steps', async () => {
  const p = setup({
    css: { [CSS_ENTRY]: '@import "tailwindcss";\n\nbody {\n  color: #213547;\n  margin: 0;\n}\n' },
    files: { '/app/src/main.tsx': '// root' },
  })
  assert.equal(await init(p.dir, p.ctx, { library: 'mantine', primary: 'teal' }), 0)
  const headings = p
    .text()
    .split('\n')
    .filter(line => /^\S/.test(line))
  assert.deepEqual(headings, ['Theme', 'Done', 'Warnings', 'Next steps'])
  assert.equal(
    p.text().split('\nDone\n')[1],
    [
      "  ✔ tw-fuse.config.ts  library 'mantine', primary 'teal'",
      '  ✔ tw-fuse/           tw-fuse.css, theme.ts, provider.tsx',
      '  ✔ src/index.css      imports ../tw-fuse/tw-fuse.css',
      '',
      'Warnings',
      '  ! src/index.css:3  body sets the page colours or font after tw-fuse: remove it',
      '',
      'Next steps',
      `  1. npm install @mantine/core@^9 @mantine/hooks@^9 tw-fuse@^${VERSION}`,
      '  2. Wrap your app root in src/main.tsx once:',
      "       import { FuseProvider } from '../tw-fuse/provider'",
      '       <FuseProvider><App /></FuseProvider>',
    ].join('\n'),
  )
})

// a create-next-app 16.5 app, its CSS as create-next-app writes it
function nextApp(io: FakeOptions['io'] = {}, layout = NEXT_LAYOUT) {
  const asked: string[] = []
  const answer = (io as { answer?: string }).answer ?? ''
  const p = setup({
    deps: { tailwindcss: '^4.3.5', next: '^16' },
    css: {
      '/app/app/globals.css': NEXT_GLOBALS.replace('--font-sans', '--font-mono: x;\n  --font-sans'),
    },
    files: { '/app/app/layout.tsx': layout },
    io: {
      ask: async question => {
        asked.push(question)
        return answer
      },
      ...io,
    },
  })
  return {
    ...p,
    asked,
    layout: () => p.files.get('/app/app/layout.tsx')!,
    css: () => p.files.get('/app/app/globals.css')!,
  }
}

test('create-next-app, the user agrees: the layout gets ModeScript and FuseProvider, the template CSS goes, Geist moves to the config', async () => {
  const p = nextApp()
  assert.equal(await init(p.dir, p.ctx, { library: 'mui', primary: 'blue' }), 0)
  assert.deepEqual(p.asked, [
    'Remove the template CSS in app/globals.css that overrides tw-fuse (:root colours, dark mode @media, body colours and font, @theme colours and font)? (Y/n)',
    'Add ModeScript and FuseProvider to app/layout.tsx? (Y/n)',
  ])
  assert.match(p.layout(), /import \{ FuseProvider, ModeScript \} from "\.\.\/tw-fuse\/provider";/)
  assert.match(p.layout(), /<FuseProvider>\{children\}<\/FuseProvider>/)
  assert.equal(
    p.css(),
    '@import "../tw-fuse/tw-fuse.css";\n\n@theme inline {\n  --font-mono: x;\n}\n',
  )
  assert.match(
    p.files.get(CONFIG)!,
    /colors: \{ success: 'green', warning: 'amber', info: 'sky' \},\n {4}font: 'var\(--font-geist-sans\)',/,
  )
  assert.match(
    p.text(),
    /✔ app\/globals\.css +imports \.\.\/tw-fuse\/tw-fuse\.css, without the template's colours and font/,
  )
  assert.match(p.text(), /✔ app\/layout\.tsx +ModeScript and FuseProvider added/)
  assert.match(p.text(), /font var\(--font-geist-sans\)/)
  assert.doesNotMatch(p.text(), /Wrap your app root|! app\/globals\.css/)
})

test('the font in the config keeps a stack with quotes readable', async () => {
  const p = setup({
    css: {
      [CSS_ENTRY]: `@import "tailwindcss";\n@theme {\n  --font-sans: 'Inter', sans-serif;\n}\n`,
    },
  })
  assert.equal(await init(p.dir, p.ctx, { library: 'mui' }), 0)
  assert.match(p.files.get(CONFIG)!, /font: '"Inter", sans-serif',/)
})

test('create-next-app, the user says no: the files stay and the steps are printed', async () => {
  const p = nextApp({ answer: 'n' } as FakeOptions['io'])
  assert.equal(await init(p.dir, p.ctx, { library: 'mui', primary: 'blue' }), 0)
  assert.equal(p.layout(), NEXT_LAYOUT)
  assert.match(p.css(), /font-family: Arial/)
  assert.match(p.text(), /Wrap your app root in app\/layout\.tsx once:/)
  assert.match(p.text(), /! app\/globals\.css:\d+ {2}body sets/)
})

test('no terminal: nothing is asked or edited but the CSS import; --yes edits without asking', async () => {
  const quiet = nextApp({ isTTY: false })
  assert.equal(await init(quiet.dir, quiet.ctx, { library: 'mui' }), 0)
  assert.deepEqual(quiet.asked, [])
  assert.equal(quiet.layout(), NEXT_LAYOUT)
  assert.match(quiet.css(), /@import "\.\.\/tw-fuse\/tw-fuse\.css";\n\n:root/)
  assert.match(quiet.text(), /Wrap your app root in app\/layout\.tsx once:/)

  const yes = nextApp({ isTTY: false, yes: true })
  assert.equal(await init(yes.dir, yes.ctx, { library: 'mui' }), 0)
  assert.deepEqual(yes.asked, [])
  assert.match(yes.layout(), /<ModeScript \/>/)
  assert.doesNotMatch(yes.css(), /Arial/)
})

test('a layout with FuseProvider already is left alone; one init does not know stays a step', async () => {
  const wired = NEXT_LAYOUT.replace(
    '{children}</body>',
    '<FuseProvider>{children}</FuseProvider></body>',
  )
  const done = nextApp({}, wired)
  assert.equal(await init(done.dir, done.ctx, { library: 'mui', primary: 'blue' }), 0)
  assert.equal(done.layout(), wired)
  assert.match(done.text(), /✔ app\/layout\.tsx +has FuseProvider already, left as it is/)
  assert.doesNotMatch(done.text(), /Wrap your app root/)
  assert.ok(!done.asked.some(question => question.includes('layout')))

  const other = NEXT_LAYOUT.replace('{children}</body>', '{children}<Footer /></body>')
  const left = nextApp({}, other)
  assert.equal(await init(left.dir, left.ctx, { library: 'mui', primary: 'blue' }), 0)
  assert.equal(left.layout(), other)
  assert.match(left.text(), /Wrap your app root in app\/layout\.tsx once:/)
})

test("Vite's src/main.tsx gets FuseProvider; installed packages are in the summary", async () => {
  const main = "import App from './App.tsx'\n\nroot.render(\n  <App />,\n)\n"
  const p = setup({ files: { '/app/src/main.tsx': main }, io: { install: true, yes: true } })
  assert.equal(await init(p.dir, p.ctx, { library: 'mantine' }), 0)
  assert.equal(
    p.files.get('/app/src/main.tsx'),
    "import App from './App.tsx'\nimport { FuseProvider } from '../tw-fuse/provider'\n\n" +
      'root.render(\n  <FuseProvider>\n    <App />\n  </FuseProvider>,\n)\n',
  )
  assert.match(p.text(), /✔ src\/main\.tsx +FuseProvider added/)
  assert.match(p.text(), /✔ packages +installed @mantine\/core, @mantine\/hooks, tw-fuse/)
  assert.match(p.text(), /Next steps\n {2}Nothing to do\./)
})

test('Next steps stand out in a terminal with colour, plain text otherwise', async () => {
  const coloured = setup({ io: { color: true } })
  await init(coloured.dir, coloured.ctx, { library: 'mantine' })
  assert.match(
    coloured.text(),
    /\n\x1b\[1;36mNext steps\x1b\[0m\n {2}\x1b\[1;36m1\.\x1b\[0m npm install/,
  )
  const plain = setup()
  await init(plain.dir, plain.ctx, { library: 'mantine' })
  assert.doesNotMatch(plain.text(), /\x1b/)
})

test('a library that renders at request time under cacheComponents gets the wrapper in the layout, not a step', async () => {
  const p = nextApp()
  p.files.set('/app/next.config.ts', 'export default {\n  cacheComponents: true,\n}\n')
  // antd is the one; its server-render prebuild needs a real antd install, so mui stands in
  const ctx = {
    ...p.ctx,
    adapters: { ...p.ctx.adapters, mui: { ...p.ctx.adapters.mui, rendersAtRequest: true } },
  }
  assert.equal(await init(p.dir, ctx, { library: 'mui', primary: 'blue' }), 0)
  assert.match(
    p.layout(),
    /<Suspense><AtRequest><FuseProvider>\{children\}<\/FuseProvider><\/AtRequest><\/Suspense>/,
  )
  assert.match(
    p.layout(),
    /async function AtRequest\(\{ children \}: \{ children: React\.ReactNode \}\)/,
  )
  assert.doesNotMatch(p.text(), /render the provider at request time/)
})
