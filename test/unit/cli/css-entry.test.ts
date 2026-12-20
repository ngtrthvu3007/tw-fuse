// Finding the CSS file that imports Tailwind, and pointing it at tw-fuse.css
import { resolve } from 'node:path'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  cssImportPath,
  findCssEntries,
  removeTemplateCss,
  rewriteCssEntry,
  templateFont,
} from '../../../src/cli/css-entry.ts'
import { fakeContext } from '../../helpers/fake-context.ts'

test('finds the CSS files that import tailwindcss, skipping node_modules, hidden folders and outDir', () => {
  const { ctx } = fakeContext({
    files: {
      '/app/src/index.css': '@import "tailwindcss";\n',
      '/app/app/globals.css': "@import 'tailwindcss' prefix(tw);\n",
      '/app/src/other.css': '.a { color: red }\n',
      '/app/node_modules/x/style.css': '@import "tailwindcss";\n',
      '/app/.next/static/a.css': '@import "tailwindcss";\n',
      '/app/tw-fuse/tw-fuse.css': '@import "tailwindcss";\n',
      '/app/src/notes.md': '@import "tailwindcss";\n',
    },
  })
  // the system's drive and separator, as a real walk gives them
  assert.deepEqual(findCssEntries(ctx.fs, '/app', '/app/tw-fuse'), [
    resolve('/app/app/globals.css'),
    resolve('/app/src/index.css'),
  ])
})

test('rewrites the plain import line and keeps the rest of the file', () => {
  const before = '/* app */\n@import "tailwindcss";\n\nbody { margin: 0 }\n'
  assert.deepEqual(rewriteCssEntry(before, '../tw-fuse/tw-fuse.css'), {
    text: '/* app */\n@import "../tw-fuse/tw-fuse.css";\n\nbody { margin: 0 }\n',
    line: '@import "tailwindcss";',
  })
  assert.deepEqual(rewriteCssEntry("@import 'tailwindcss'\n", './tw-fuse/tw-fuse.css'), {
    text: '@import "./tw-fuse/tw-fuse.css";\n',
    line: "@import 'tailwindcss'",
  })
})

test('an import with options is left alone and reported for a manual change', () => {
  const css = '@import "tailwindcss" prefix(tw);\n'
  assert.deepEqual(rewriteCssEntry(css, '../tw-fuse/tw-fuse.css'), {
    manual: '@import "tailwindcss" prefix(tw);',
  })
})

test('the import path is relative to the CSS entry, with ./ when needed', () => {
  assert.equal(cssImportPath('/app/src/index.css', '/app/tw-fuse'), '../tw-fuse/tw-fuse.css')
  assert.equal(cssImportPath('/app/index.css', '/app/tw-fuse'), './tw-fuse/tw-fuse.css')
  assert.equal(cssImportPath('/app/src/styles/main.css', '/app/src/theme'), '../theme/tw-fuse.css')
})

// create-next-app 16.5's app/globals.css, after init pointed it at tw-fuse.css
const NEXT_GLOBALS = `@import "../tw-fuse/tw-fuse.css";

:root {
  --background: #ffffff;
  --foreground: #171717;
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --font-sans: var(--font-geist-sans);
  --font-mono: var(--font-geist-mono);
}

@media (prefers-color-scheme: dark) {
  :root {
    --background: #0a0a0a;
    --foreground: #ededed;
  }
}

body {
  background: var(--background);
  color: var(--foreground);
  font-family: Arial, Helvetica, sans-serif;
}
`

test("create-next-app's template CSS goes; its mono font stays, its sans font is read for the config", () => {
  assert.equal(templateFont(NEXT_GLOBALS), 'var(--font-geist-sans)')
  assert.deepEqual(removeTemplateCss(NEXT_GLOBALS), {
    text: '@import "../tw-fuse/tw-fuse.css";\n\n@theme inline {\n  --font-mono: var(--font-geist-mono);\n}\n',
    removed: [
      ':root colours',
      'dark mode @media',
      'body colours and font',
      '@theme colours and font',
    ],
  })
  const noMono = NEXT_GLOBALS.replace('  --font-mono: var(--font-geist-mono);\n', '')
  assert.equal(removeTemplateCss(noMono).text, '@import "../tw-fuse/tw-fuse.css";\n')
})

test('CSS of another shape stays: own variables, a body with margins, a :root with colours', () => {
  const own = [
    '@import "tailwindcss";',
    ':root {\n  --background: #fff;\n  --brand: #7c63ff;\n}',
    'body {\n  margin: 0;\n  color: red;\n}',
    ':root {\n  color: #213547;\n}',
    '',
  ].join('\n')
  assert.deepEqual(removeTemplateCss(own), { text: own, removed: [] })
  assert.equal(templateFont(own), undefined)
})
