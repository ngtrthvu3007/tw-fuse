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
