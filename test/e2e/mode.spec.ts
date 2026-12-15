import { expect, test, type Page } from '@playwright/test'
import { STORAGE_KEY } from './probe'

declare global {
  interface Window {
    __modeLog: { mode: string | null; t: number }[]
  }
}

// Before any page script: seed the stored mode and log every data-mode value with its time
async function watchMode(page: Page, stored?: string) {
  await page.addInitScript(
    ([key, value]) => {
      if (value) {
        localStorage.setItem(key, value)
      }
      window.__modeLog = []
      new MutationObserver(records => {
        if (records.some(r => r.target === document.documentElement)) {
          window.__modeLog.push({
            mode: document.documentElement.dataset.mode ?? null,
            t: performance.now(),
          })
        }
      }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-mode'] })
    },
    [STORAGE_KEY, stored ?? ''],
  )
}

const firstPaint = (page: Page) =>
  page.evaluate(() => performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null)

test('dark stored: data-mode is dark before the first paint and never changes', async ({
  page,
}) => {
  await watchMode(page, 'dark')
  await page.goto('/')
  await expect(page.locator('#btn-primary')).toBeVisible()
  await expect.poll(() => firstPaint(page)).not.toBeNull()
  const log = await page.evaluate(() => window.__modeLog)
  expect(log.length).toBeGreaterThan(0)
  expect(log[0].t).toBeLessThan((await firstPaint(page))!)
  expect(new Set(log.map(e => e.mode))).toEqual(new Set(['dark']))
})

test('a dark OS with light chosen stays light', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await watchMode(page, 'light')
  await page.goto('/')
  await expect(page.locator('#btn-primary')).toBeVisible()
  expect(new Set((await page.evaluate(() => window.__modeLog)).map(e => e.mode))).toEqual(
    new Set(['light']),
  )
})

test('system follows the OS', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark')
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'light')
})

test('mode survives a throwing localStorage', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(String(e)))
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('blocked', 'SecurityError')
    }
    Storage.prototype.getItem = () => {
      throw new DOMException('blocked', 'SecurityError')
    }
  })
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'light')
  await page.click('#toggle')
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark')
  expect(errors).toEqual([])
})
