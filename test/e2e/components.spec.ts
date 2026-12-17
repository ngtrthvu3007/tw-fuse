import { expect, test } from '@playwright/test'
import { SEL, STORAGE_KEY, expected, rgb, style } from './probe'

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
