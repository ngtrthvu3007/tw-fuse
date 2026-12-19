import { expect, test, type Page } from '@playwright/test'
import { LIB, SEL, STORAGE_KEY, expected, regenerate, rgb, style } from './probe'

for (const mode of ['light', 'dark'] as const) {
  test(`${mode}: components, table lines, modal surface and page background take the token colours`, async ({
    page,
  }) => {
    const t = expected[mode].color
    await page.addInitScript(([key, m]) => localStorage.setItem(key, m), [STORAGE_KEY, mode])
    await page.goto('/')
    await expect
      .poll(() => style(page, '#btn-primary', 'background-color'))
      .toBe(rgb(t.primary.DEFAULT))
    expect(await style(page, SEL.inputBorder, 'border-top-color')).toBe(rgb(t.input))
    expect(await style(page, SEL.tableCell, 'border-bottom-color')).toBe(rgb(t.border))
    expect(await style(page, 'body', 'background-color')).toBe(rgb(t.background))
    expect(await style(page, '#success', 'background-color')).toBe(rgb(t.success.DEFAULT))
    expect(await style(page, '#btn-text', 'color')).toBe(rgb(t.primary.DEFAULT))
    expect(await style(page, '#card', 'background-color')).toBe(rgb(t.surface))
    expect(await style(page, '#btn-danger', 'background-color')).toBe(rgb(t.danger.DEFAULT))
    expect(await style(page, '#btn-danger', 'color')).toBe(rgb(t.danger.foreground))
    if (SEL.checkbox) {
      expect(await style(page, SEL.checkbox, 'border-top-color')).toBe(rgb(t.input))
      const radius = parseFloat(await style(page, SEL.checkbox, 'border-top-left-radius'))
      expect(radius, 'a checkbox is not a circle').toBeLessThanOrEqual(4)
    }
    await page.click('#open-modal')
    await expect.poll(() => style(page, SEL.modalSurface, 'background-color')).toBe(rgb(t.surface))
    expect(await style(page, SEL.modalSurface, 'background-image'), 'no overlay').toBe('none')
  })
}

test('bare rounded is rounded-md is the theme radius', async ({ page }) => {
  await page.goto('/')
  const radius = `${expected.light.radius.md}px`
  await expect.poll(() => style(page, '#rounded-md', 'border-top-left-radius')).toBe(radius)
  expect(await style(page, '#rounded', 'border-top-left-radius')).toBe(radius)
})

test('a select opened inside a modal is on top', async ({ page }) => {
  await page.goto('/')
  await page.click('#open-modal')
  const option = page.locator(SEL.option).filter({ visible: true }).first()
  await expect(option).toBeVisible()
  const isOnTop = () =>
    option.evaluate(el => {
      const r = el.getBoundingClientRect()
      const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
      return Boolean(hit && (hit === el || el.contains(hit)))
    })
  // both open with an animation
  await expect.poll(isOnTop).toBe(true)
})

// antd's Progress and processing Tag and Badge read its info colour; tw-fuse gives them primary
async function antdInfoFills(page: Page) {
  await page.goto('/gallery')
  const fill = (selector: string) => style(page, selector, 'background-color')
  return [
    // the regenerated files are served: --fuse-info comes and goes with colors.info
    (await style(page, 'html', '--fuse-info')) !== '',
    await fill('[data-gallery=Progress] .ant-progress-track'),
    await fill('[data-gallery=Tag] .ant-tag-processing.ant-tag-solid'),
    await fill('[data-gallery=Badge] .ant-badge-status-processing'),
  ]
}

test('antd: Progress, processing Tag and Badge take primary, with or without info; flat buttons', async ({
  page,
}) => {
  test.skip(LIB !== 'antd', 'antd only')
  const shadow = () => style(page, '[data-gallery=Button] .ant-btn-color-primary', 'box-shadow')
  // the default theme last: the next specs get it back
  const themes: Record<string, string>[] = [
    { THEME: JSON.stringify({ colors: { success: 'emerald' } }) },
    {},
  ]
  try {
    for (const env of themes) {
      expect(regenerate(env)).toBe(0)
      for (const mode of ['light', 'dark'] as const) {
        await page.addInitScript(([key, m]) => localStorage.setItem(key, m), [STORAGE_KEY, mode])
        const primary = rgb(expected[mode].color.primary.DEFAULT)
        await expect
          .poll(() => antdInfoFills(page), { timeout: 15_000 })
          .toEqual([!env.THEME, primary, primary, primary])
        expect(await shadow()).toBe('none')
      }
    }
  } finally {
    regenerate()
  }
})
