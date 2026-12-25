// Server rendering with Next.js App Router and cacheComponents. Two loads per case:
//   pre:  JS blocked: the server HTML, CSS and inline ModeScript, what shows before hydration
//   post: a normal load, read after hydration, with the colours of every frame painted on the way
import { spawnSync } from 'node:child_process'
import { cpSync, rmSync } from 'node:fs'
import { basename } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test, type BrowserContext } from '@playwright/test'
import { MODE_ATTRIBUTES } from '../../src/runtime/mode-attributes.gen.ts'
import { LIB, STORAGE_KEY, expected, rgb } from './probe'

declare global {
  interface Window {
    __modeLog: (string | null)[]
    __frames: string[]
    __mains: Set<Element>
  }
}

// what the server HTML must carry: a class of the library's button, the library's CSS variables
const SERVER_HTML: Record<string, { button: string; variable: string }> = {
  antd: { button: 'ant-btn', variable: '--ant-' },
  mui: { button: 'MuiButton-root', variable: '--mui-' },
  mantine: { button: 'mantine-Button-root', variable: '--mantine-' },
  chakra: { button: 'chakra-button', variable: '--chakra-' },
}
// antd reads Math.random() while rendering: with cacheComponents it renders at request time
const AT_REQUEST = LIB === 'antd'

const CASES = [
  { id: 'A', stored: 'dark', os: 'light' },
  { id: 'B', stored: 'light', os: 'dark' },
] as const
const ORDER = ['theme', 'base', LIB, 'components', 'utilities']

async function seed(ctx: BrowserContext, stored: string) {
  await ctx.addInitScript(
    ([key, value]) => {
      try {
        localStorage.setItem(key, value)
      } catch {
        /* blocked */
      }
      window.__modeLog = []
      new MutationObserver(records => {
        if (records.some(r => r.target === document.documentElement)) {
          window.__modeLog.push(document.documentElement.dataset.mode ?? null)
        }
      }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-mode'] })
    },
    [STORAGE_KEY, stored],
  )
}

// The colours of <main> and <body> at every frame, kept when they change
async function recordFrames(ctx: BrowserContext) {
  await ctx.addInitScript(() => {
    window.__frames = []
    const tick = () => {
      if (document.querySelector('main')) {
        const colours = Array.from(document.querySelectorAll('body, main *'), element => {
          const style = getComputedStyle(element)
          return `${element.id || element.tagName} ${style.color} ${style.backgroundColor}`
        }).join('; ')
        if (window.__frames.at(-1) !== colours) {
          window.__frames.push(colours)
        }
      }
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
}

const modeAttributes = (attributes: readonly string[]) => {
  const html = document.documentElement
  return {
    'data-mode': html.dataset.mode,
    ...Object.fromEntries(attributes.map(name => [name, html.getAttribute(name)])),
    class: ['dark', 'light'].filter(name => html.classList.contains(name)).join(' '),
    'color-scheme': html.style.colorScheme,
  }
}

// Effective top-level layer order (first appearance of each name), plus the colours that matter
const snapshot = () => {
  const seen: string[] = []
  const add = (name: string) => {
    const top = name.split('.')[0]
    if (top && !seen.includes(top)) {
      seen.push(top)
    }
  }
  const walk = (rules: CSSRuleList) => {
    for (const r of Array.from(rules)) {
      if (r instanceof CSSLayerStatementRule) {
        r.nameList.forEach(add)
      } else if (r instanceof CSSLayerBlockRule) {
        add(r.name)
      }
    }
  }
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      walk(sheet.cssRules)
    } catch {
      /* cross-origin */
    }
  }
  const btn = document.querySelector('#btn-primary')
  // every element of the page, so a component that renders light colours before hydration shows up
  const colours = Array.from(document.querySelectorAll('main *')).map(element => {
    const style = getComputedStyle(element)
    const name = `${element.tagName.toLowerCase()}.${String(element.className).split(' ')[0]}`
    return `${name} ${style.color} ${style.backgroundColor} ${style.borderTopColor}`
  })
  return {
    order: seen,
    button: btn ? getComputedStyle(btn).backgroundColor : null,
    body: getComputedStyle(document.body).backgroundColor,
    colours,
  }
}

const inOrder = (order: string[]) =>
  ORDER.every(
    (n, i) => order.includes(n) && (i === 0 || order.indexOf(ORDER[i - 1]) < order.indexOf(n)),
  )

for (const c of CASES) {
  test(`${c.id}: ${c.stored} stored, OS ${c.os}`, async ({ browser, baseURL }) => {
    const t = expected[c.stored].color

    const preCtx = await browser.newContext({ colorScheme: c.os, baseURL })
    await seed(preCtx, c.stored)
    await preCtx.route(/\/_next\/static\/.*\.js(\?.*)?$/, route => route.abort())
    const pre = await preCtx.newPage()
    await pre.goto('/')
    const before = await pre.evaluate(snapshot)
    const attributes = await pre.evaluate(modeAttributes, MODE_ATTRIBUTES)
    await preCtx.close()
    expect(attributes, 'mode attributes before hydration').toEqual({
      'data-mode': c.stored,
      ...Object.fromEntries(MODE_ATTRIBUTES.map(name => [name, c.stored])),
      class: c.stored,
      'color-scheme': c.stored,
    })
    expect(inOrder(before.order), before.order.join(', ')).toBe(true)
    expect(before.button, 'button before hydration').toBe(rgb(t.primary.DEFAULT))
    expect(before.body, 'page before hydration').toBe(rgb(t.background))

    const ctx = await browser.newContext({ colorScheme: c.os, baseURL })
    await seed(ctx, c.stored)
    await recordFrames(ctx)
    const page = await ctx.newPage()
    const problems: string[] = []
    page.on('console', m => {
      if (/hydrat|did not match|mismatch/i.test(m.text())) {
        problems.push(m.text().slice(0, 200))
      }
    })
    page.on('pageerror', e => problems.push(String(e).slice(0, 200)))
    await page.goto('/')
    await expect(page.locator('#tok')).toHaveText(t.primary.DEFAULT)
    const after = await page.evaluate(snapshot)
    const log = await page.evaluate(() => window.__modeLog)
    // a few more frames, so a late correction is recorded too
    await page.waitForTimeout(100)
    const frames = await page.evaluate(() => window.__frames)
    await ctx.close()
    expect(inOrder(after.order), after.order.join(', ')).toBe(true)
    expect(after.button, 'button after hydration').toBe(rgb(t.primary.DEFAULT))
    expect(after.body, 'page after hydration').toBe(rgb(t.background))
    expect(new Set(log), 'data-mode never flips').toEqual(new Set([c.stored]))
    const changed = after.colours.filter((line, index) => line !== before.colours[index])
    expect(changed, 'colours that change at hydration').toEqual([])
    expect(frames.slice(0, -1), 'frames that differ from the last one (a flash)').toEqual([])
    expect(problems).toEqual([])
  })
}

// React has put its props on the node
const hydrated = () => /__reactProps/.test(Object.keys(document.querySelector('main') ?? {}).join())

for (const { colorScheme, reducedMotion } of [
  { colorScheme: 'light', reducedMotion: 'no-preference' },
  { colorScheme: 'dark', reducedMotion: 'reduce' },
] as const) {
  test(`hydration keeps the server-rendered page: ${colorScheme}, motion ${reducedMotion}`, async ({
    browser,
    baseURL,
  }) => {
    // whether the page has hydrated when the setting arrives varies from load to load
    for (let load = 0; load < 5; load++) {
      const ctx = await browser.newContext({ colorScheme, reducedMotion, baseURL })
      await ctx.addInitScript(() => {
        window.__mains = new Set()
        // streaming moves <main>; only a remount makes a new one
        new MutationObserver(() => {
          const main = document.querySelector('main')
          if (main) {
            window.__mains.add(main)
          }
        }).observe(document, { subtree: true, childList: true })
      })
      const page = await ctx.newPage()
      await page.goto('/')
      await page.waitForFunction(hydrated)
      await page.waitForTimeout(300)
      expect(await page.evaluate(() => window.__mains.size), `load ${load}`).toBe(1)
      // the server's light value is corrected, also where the library's hooks hand it to JavaScript
      if (LIB !== 'chakra') {
        await expect(page.locator('#mode-value')).toHaveAttribute('data-value', colorScheme)
      }
      await ctx.close()
    }
  })
}

test('prerendered at build time', async ({ request }) => {
  const headers = (await request.get('/')).headers()
  // a static route sends it twice: '1, 1'
  expect(headers['x-nextjs-prerender']).toContain('1')
  if (AT_REQUEST) {
    // a static shell; the provider and the page stream in per request
    expect(headers['x-nextjs-postponed']).toBe('1')
  } else {
    expect(headers['x-nextjs-cache']).toBe('HIT')
    expect(headers['x-nextjs-postponed']).toBeUndefined()
  }
})

test('server HTML is complete', async ({ request }) => {
  const html = await (await request.get('/')).text()
  const { button, variable } = SERVER_HTML[LIB]
  for (const id of ['tok', 'btn-primary', 'input', 'table']) {
    expect(html, `#${id}`).toContain(`id="${id}"`)
  }
  expect(html, 'library class').toContain(button)
  expect(html, 'library CSS variables').toContain(variable)
  expect(html, 'tw-fuse CSS').toMatch(/<link rel="stylesheet"[^>]+\.css"/)
  // inline in <head>, so it runs before the first paint
  const head = html.slice(0, html.indexOf('<body'))
  expect(head, 'ModeScript in <head>').toContain(`localStorage.getItem('${STORAGE_KEY}')`)
})

test('antd: next build fails without Suspense + connection()', () => {
  test.skip(!AT_REQUEST, 'MUI, Mantine and Chakra prerender without them')
  test.setTimeout(120_000)
  const fixture = fileURLToPath(new URL('./fixtures/next/', import.meta.url))
  // a copy at the same depth, so the build being served stays as it is
  const copy = fileURLToPath(new URL('./fixtures/next-plain/', import.meta.url))
  cpSync(fixture, copy, { recursive: true, filter: path => basename(path) !== '.next' })
  try {
    const next = fileURLToPath(new URL('../../node_modules/next/dist/bin/next', import.meta.url))
    const build = spawnSync(process.execPath, [next, 'build', copy], {
      env: { ...process.env, LIB, PLAIN_PROVIDER: '1' },
      encoding: 'utf8',
    })
    expect(build.status).not.toBe(0)
    expect(build.stdout + build.stderr).toContain('Math.random()')
  } finally {
    rmSync(copy, { recursive: true, force: true })
  }
})
