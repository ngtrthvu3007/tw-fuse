// Finding the CSS file that imports Tailwind, and pointing it at tw-fuse.css
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cssImportPath, findCssEntries, rewriteCssEntry } from '../../../src/cli/css-entry.ts'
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
  assert.deepEqual(findCssEntries(ctx.fs, '/app', '/app/tw-fuse'), [
    '/app/app/globals.css',
    '/app/src/index.css',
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
