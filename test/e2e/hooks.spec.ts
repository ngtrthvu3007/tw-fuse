import { expect, test } from '@playwright/test'
import { expected } from './probe'

test('useToken follows the mode', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#tok')).toHaveText(expected.light.color.primary.DEFAULT)
  await page.click('#toggle')
  await expect(page.locator('#tok')).toHaveText(expected.dark.color.primary.DEFAULT)
})

test('cssVar names the variable; extra colours are there', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#cssvar')).toHaveText('var(--fuse-primary)')
  await expect(page.locator('#tok-success')).toHaveText(expected.light.color.success.DEFAULT)
})

test("useToken().breakpoints are Tailwind's, where md: switches; cssVar names the duration", async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.locator('#cssvar-motion')).toHaveText('var(--fuse-duration)')
  const breakpoints: Record<string, number> = JSON.parse(
    await page.locator('#tok-breakpoints').innerText(),
  )
  expect(breakpoints).toEqual(expected.light.breakpoints)
  const md = breakpoints.md
  for (const [width, shown] of [
    [md - 1, false],
    [md, true],
  ] as const) {
    await page.setViewportSize({ width, height: 800 })
    await expect(page.locator('#tw-breakpoints .md\\:inline')).toBeVisible({ visible: shown })
  }
})
