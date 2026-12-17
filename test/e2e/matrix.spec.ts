import { expect, test } from '@playwright/test'
import { expected, regenerate, rgb, style, TAB_BACK } from './probe'

const t = expected.light.color
test.describe.configure({ mode: 'serial' })
test.afterAll(() => {
  regenerate()
})

test('default order: plain utilities beat library styles', async ({ page }) => {
  await page.goto('/')
  await expect.poll(() => style(page, '#btn-util', 'background-color')).toBe(rgb(t.danger.DEFAULT))
  expect(await style(page, '#btn-util', 'border-top-left-radius')).toBe('0px')
})

test('library above utilities: library styles win', async ({ page }) => {
  expect(
    regenerate({ LAYERS: JSON.stringify(['theme', 'base', 'components', 'utilities', 'library']) }),
  ).toBe(0)
  // the dev server picks the new file up asynchronously: reload until it serves it
  await expect
    .poll(
      async () => {
        await page.goto('/')
        return style(page, '#btn-util', 'background-color')
      },
      { timeout: 15_000 },
    )
    .toBe(rgb(t.primary.DEFAULT))
})

test('library below base: generate refuses and writes nothing', () => {
  expect(
    regenerate({ LAYERS: JSON.stringify(['theme', 'library', 'base', 'components', 'utilities']) }),
  ).toBe(1)
})

test('an override of primary reaches the button and the focus ring', async ({ page }) => {
  const violet = '#7c3aed'
  expect(
    regenerate({ OVERRIDE: JSON.stringify({ light: { primary: { DEFAULT: violet } } }) }),
  ).toBe(0)
  await expect
    .poll(
      async () => {
        await page.goto('/')
        // theme.ts colours the button and tw-fuse.css the ring: wait for both
        const fill = await style(page, '#btn-primary', 'background-color')
        return [fill, await style(page, 'html', '--fuse-ring')]
      },
      { timeout: 15_000 },
    )
    .toEqual([rgb(violet), violet])
  await page.focus('#btn-secondary')
  await page.keyboard.press(TAB_BACK) // keyboard navigation, so :focus-visible applies
  await expect.poll(() => style(page, '#btn-primary', 'outline-color')).toBe(rgb(violet))
})
