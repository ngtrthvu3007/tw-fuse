import { expect, test, type Page } from '@playwright/test'
import { expected, regenerate } from './probe'

const HEIGHT = 800

const reached = (page: Page, selector: string) =>
  page
    .locator(selector)
    .evaluate(el => (el as HTMLElement).innerText.split(/\s+/).filter(Boolean).sort().join(' '))

async function servedNames(page: Page) {
  await page.goto('/')
  return (await reached(page, '#tw-breakpoints')).split(' ')
}

test("breakpoints: 'library': the library's hook and Tailwind's classes switch at the same widths", async ({
  page,
}) => {
  try {
    // loaded first: on a fresh dev server, a change made before the first load can go unseen
    await page.goto('/')
    expect(regenerate({ BREAKPOINTS: 'library' })).toBe(0)
    const breakpoints = Object.entries(expected.breakpoints)
    // the narrowest one differs from Tailwind's in every library, so it shows the new CSS is served
    const [narrowest, narrowestPx] = breakpoints[0]
    await page.setViewportSize({ width: narrowestPx, height: HEIGHT })
    await expect.poll(() => servedNames(page), { timeout: 15_000 }).toContain(narrowest)
    // useToken() hands JS the widths the classes switch at
    await expect(page.locator('#tok-breakpoints')).toHaveText(JSON.stringify(expected.breakpoints))
    for (const [name, px] of breakpoints) {
      // one pixel under the boundary, then on it
      for (const width of [px - 1, px]) {
        await page.setViewportSize({ width, height: HEIGHT })
        const want = breakpoints
          .filter(([, from]) => from <= width)
          .map(([reachedName]) => reachedName)
          .sort()
          .join(' ')
        await expect
          .poll(
            async () => [
              await reached(page, '#lib-breakpoints'),
              await reached(page, '#tw-breakpoints'),
            ],
            {
              message: `${name} at ${width}px`,
              timeout: 15_000,
            },
          )
          .toEqual([want, want])
      }
    }
  } finally {
    regenerate()
  }
})
