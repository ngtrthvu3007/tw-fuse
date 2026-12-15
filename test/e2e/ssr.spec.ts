// Server rendering with Next.js App Router. Two loads per case:
//   pre:  JS bundles blocked: the server HTML + CSS + the inline ModeScript, i.e. what shows before hydration
//   post: a normal load, read after hydration
import { expect, test, type BrowserContext } from '@playwright/test'
import { LIB, STORAGE_KEY, expected, rgb } from './probe'

declare global {
  interface Window {
    __modeLog: (string | null)[]
  }
}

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
    await preCtx.close()
    expect(inOrder(before.order), before.order.join(', ')).toBe(true)
    expect(before.button, 'button before hydration').toBe(rgb(t.primary.DEFAULT))
    expect(before.body, 'page before hydration').toBe(rgb(t.background))

    const ctx = await browser.newContext({ colorScheme: c.os, baseURL })
    await seed(ctx, c.stored)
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
    await ctx.close()
    expect(inOrder(after.order), after.order.join(', ')).toBe(true)
    expect(after.button, 'button after hydration').toBe(rgb(t.primary.DEFAULT))
    expect(after.body, 'page after hydration').toBe(rgb(t.background))
    expect(new Set(log), 'data-mode never flips').toEqual(new Set([c.stored]))
    const changed = after.colours.filter((line, index) => line !== before.colours[index])
    expect(changed, 'colours that change at hydration').toEqual([])
    expect(problems).toEqual([])
  })
}
