import { expect, test } from '@playwright/test'
import { SEL, expected, rgb, style, TAB_BACK } from './probe'

const t = expected.light.color

test('hover takes primary.hover', async ({ page }) => {
  await page.goto('/')
  await page.hover('#btn-primary')
  await expect
    .poll(() => style(page, '#btn-primary', 'background-color'))
    .toBe(rgb(t.primary.hover))
})

test('keyboard focus draws a 2px ring in the ring colour', async ({ page }) => {
  await page.goto('/')
  await page.focus('#btn-secondary')
  await page.keyboard.press(TAB_BACK) // keyboard navigation, so :focus-visible applies
  await expect.poll(() => style(page, '#btn-primary', 'outline-width')).toBe('2px')
  expect(await style(page, '#btn-primary', 'outline-color')).toBe(rgb(t.ring))
})

test('an invalid input is outlined in danger.DEFAULT', async ({ page }) => {
  await page.goto('/')
  await expect
    .poll(() => style(page, SEL.invalidBorder, 'border-top-color'))
    .toBe(rgb(t.danger.DEFAULT))
})
