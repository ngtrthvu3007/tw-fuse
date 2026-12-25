import { expect, test, type Page } from '@playwright/test'
import { LIB, expected, regenerate } from './probe'

type Timing = { duration: number; easing: string }
const TAILWIND = '#tw-motion'
const LIBRARY = '#lib-motion'
const MOTION = { duration: 400, easing: 'cubic-bezier(0.1, 0.2, 0.3, 0.4)' }
const SAMPLE_MS = 600
const SETTLE_MS = 100

// Presses the motion toggle, then records each element's animations until they settle
function animations(page: Page): Promise<Record<string, Timing[]>> {
  return page.evaluate(
    async ([selectors, ms]) => {
      const seen = new Map<string, Map<Animation, { duration: number; easing: string }>>(
        selectors.map(selector => [selector, new Map()]),
      )
      const timing = (animation: Animation) => {
        const effect = animation.effect as KeyframeEffect
        // a CSS animation carries its timing function on the keyframes
        const easing =
          animation instanceof CSSAnimation
            ? effect.getKeyframes()[0]?.easing
            : effect.getTiming().easing
        return { duration: Number(effect.getComputedTiming().duration), easing: String(easing) }
      }
      const running = () =>
        selectors.some(
          selector => document.querySelector(selector)?.getAnimations({ subtree: true }).length,
        )
      // an appear transition still running would be reversed, and shortened
      while (running()) {
        await new Promise(requestAnimationFrame)
      }
      document.querySelector<HTMLElement>('#motion-toggle')!.click()
      const end = performance.now() + ms
      while (performance.now() < end) {
        for (const [selector, found] of seen) {
          for (const animation of document
            .querySelector(selector)
            ?.getAnimations({ subtree: true }) ?? []) {
            found.set(animation, timing(animation))
          }
        }
        await new Promise(requestAnimationFrame)
      }
      return Object.fromEntries(
        [...seen].map(([selector, found]) => [selector, [...found.values()]]),
      )
    },
    [[TAILWIND, LIBRARY], SAMPLE_MS] as const,
  )
}

async function bothWays(page: Page) {
  return [await animations(page), await animations(page)]
}

async function servedDuration(page: Page) {
  await page.goto('/')
  return page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--fuse-duration'),
  )
}

test("Tailwind's default transition is the library's own", async ({ page }) => {
  await page.goto('/')
  await expect(page.locator(LIBRARY)).toBeAttached()
  for (const run of await bothWays(page)) {
    expect(run[TAILWIND]).toEqual([expected.motion])
  }
  // useToken() hands JS the same transition
  await expect(page.locator('#tok-motion')).toHaveText(JSON.stringify(expected.motion))
})

test('theme.motion: Tailwind and a library transition component run at it', async ({ page }) => {
  try {
    // loaded first: on a fresh dev server, a change made before the first load can go unseen
    await page.goto('/')
    expect(regenerate({ MOTION: JSON.stringify(MOTION) })).toBe(0)
    // the dev server serves the regenerated files after a moment
    await expect.poll(() => servedDuration(page), { timeout: 15_000 }).toBe(`${MOTION.duration}ms`)
    await expect(page.locator(LIBRARY)).toBeAttached()
    for (const run of await bothWays(page)) {
      expect(run[TAILWIND]).toEqual([MOTION])
      expect(run[LIBRARY].length, 'the library animates').toBeGreaterThan(0)
      for (const timing of run[LIBRARY]) {
        expect(timing).toEqual(MOTION)
      }
    }
    await expect(page.locator('#tok-motion')).toHaveText(JSON.stringify(MOTION))
  } finally {
    regenerate()
  }
})

test('reduced motion: neither Tailwind nor the library animates', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator(LIBRARY)).toBeAttached()
  const content = page.locator(LIBRARY).getByText(/^(Body|Fade)$/)
  // hidden, then shown again; each reaches its end state at once
  for (const hidden of [true, false]) {
    const run = await animations(page)
    expect(run[TAILWIND].filter(timing => timing.duration > 0)).toEqual([])
    expect(run[LIBRARY].filter(timing => timing.duration > 0)).toEqual([])
    // measured: Chakra's controlled Collapsible stays shown when closed, reduced motion or not
    if (LIB !== 'chakra') {
      await (hidden ? expect(content).toBeHidden() : expect(content).toBeVisible())
    }
  }
})

test('turning reduced motion on and off stops the animations and keeps the page mounted', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.locator(LIBRARY)).toBeAttached()
  const main = await page.locator('main').elementHandle()
  for (const reducedMotion of ['reduce', 'no-preference'] as const) {
    await page.emulateMedia({ reducedMotion })
    // the provider renders again after the media query's change event
    await page.waitForTimeout(SETTLE_MS)
    expect(await main!.evaluate(node => node.isConnected), reducedMotion).toBe(true)
    const run = await animations(page)
    const moving = run[LIBRARY].filter(timing => timing.duration > 0)
    expect(moving.length > 0, `${reducedMotion}: the library animates`).toBe(
      reducedMotion === 'no-preference',
    )
  }
})
