// Every component of the library under test, in light and dark: readable text, controls that stand out, checkboxes
// that look like checkboxes. src/gallery/<lib>.tsx of the Vite fixture holds the components, measure.ts the rules.
import { readFileSync } from 'node:fs'
import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test'
import { LIB, STORAGE_KEY, regenerate } from './probe'

// What the library does on purpose, or gives no way to change. One that no longer matches fails the test: remove it
const KNOWN: Record<string, { problem: RegExp; why: string }[]> = {
  antd: [
    { problem: /(Calendar|DatePicker): "\d\d"/, why: 'days of another month are dimmed' },
    {
      problem: /Layout: "(Header|Sider)"/,
      why: 'plain antd too: the text colour is left to the app',
    },
    { problem: /ColorPicker: \w+ ""/, why: 'a borderless select next to its own field' },
    { problem: /TourPrimary: "Finish"/, why: 'the button is drawn with a white no token changes' },
  ],
  mui: [{ problem: /Table: combobox/, why: 'the rows-per-page select has no outline' }],
  mantine: [
    {
      problem: /TextInput: \w+ "Placeholder"/,
      why: 'the filled and unstyled variants have no outline',
    },
    {
      problem: /(NavLink: "Description"|Blockquote: "Cite")/,
      why: 'dimmed with opacity, 4.1 to 4.4',
    },
  ],
  chakra: [
    { problem: /Command: combobox "Search"/, why: 'the search row is told by the line under it' },
    { problem: /Select: \w+ ""/, why: 'the subtle variant has no outline' },
    {
      problem: /Switch: switch "On"/,
      why: 'the raised variant has a pale track under a solid thumb',
    },
  ],
}
// The same for an element under the pointer, pressed or focused
const KNOWN_STATES: Record<string, { problem: RegExp; why: string }[]> = {
  antd: [{ problem: /focus (Carousel|Calendar|TimePicker):/, why: 'antd draws no focus there' }],
  mui: [{ problem: /focus Table: combobox/, why: 'the rows-per-page select only takes a tint' }],
  mantine: [
    {
      problem: /focus Select: combobox ""/,
      why: 'an invalid field keeps its red border: the caret tells',
    },
    { problem: /focus TextInput: input/, why: 'the same, and the unstyled variant' },
  ],
  chakra: [
    {
      problem: /focus ColorPicker: slider "saturation/,
      why: 'a white ring, on the colours the thumb picks from',
    },
  ],
}
// Hard ones: a yellow, no hue at all, a bright hex colour; square and very round corners; warm and cool grays
const THEMES = {
  yellow: {
    primary: 'yellow',
    gray: 'stone',
    colors: { success: 'lime', warning: 'orange', info: 'cyan' },
  },
  zinc: {
    primary: 'zinc',
    gray: 'zinc',
    danger: 'rose',
    colors: { success: 'green', warning: 'yellow', info: 'indigo' },
    radius: 0,
  },
  pink: {
    primary: '#ff4fa3',
    gray: 'slate',
    colors: { success: 'teal', warning: 'amber', info: 'violet' },
    radius: 20,
  },
}
// Hover and pressed: libraries lay a translucent tint over, so a little less than the 4.5 at rest
const MIN_UNDER_POINTER = 4
const FOCUS_STOPS = 260
// WebKit tabs to fields only, as Safari does; Option+Tab reaches every control
const TAB = process.env.BROWSER === 'webkit' ? 'Alt+Tab' : 'Tab'
// an overlay page holds its trigger and its popup: five toasts of three stops each
const OVERLAY_STOPS = 16
// a menu or a list holds focus on itself or its first item from the start, and moves it with an arrow key
const SHOWN_BY_ARROW = /: (menu|listbox|tree|menuitem|option) "/
// Not in the gallery: nothing of their own to see
const UNSEEN: Record<string, RegExp> = {
  antd: /^(BorderBeam|Listy|BackTop|Grid)$/,
  mui: /^(Box|ButtonBase|ClickAwayListener|Collapse|Container|CssBaseline|Fade|GlobalStyles|FilledInput|FormControlLabel|FormGroup|FormLabelRoot|Grow|Icon|InitColorSchemeScript|ListItemSecondaryAction|MenuList|ModalManager|NoSsr|OutlinedInput|Portal|ScopedCssBaseline|Slide|Stack|StepButton|StepConnector|StepIcon|SvgIcon|SwipeableDrawer|TabScrollButton|TableContainer|TextareaAutosize|Unstable_TrapFocus|Zoom)$/,
  mantine:
    /^(AlphaSlider|AspectRatio|BackgroundImage|Box|Center|CheckIcon|CloseIcon|Collapse|ColorSchemeScript|Combobox.*|Container|CopyButton|FileButton|FlatTreeNode|Flex|Floating\w+|FocusTrap.*|Grid.*|Group|HueSlider|Image|InlineStyles|Input.*|Marquee|Mention|NativeScrollArea|NumberFormatter|OptionalPortal|OptionsDropdown|OverflowList|Overlay|Portal|RemoveScroll|RollingNumber|Scroll.*|SimpleGrid|Space|Splitter.*|Stack|Transition|UnstyledButton|VisuallyHidden)$/,
  chakra:
    /^(AbsoluteCenter|AspectRatio|Bleed|Box|Carousel.*|Center|Circle|ClientOnly|Container|DownloadTrigger|Flex|Float|FloatingPanel.*|FocusTrap|For|Format\w+|Grid.*|Group|Icon|Image|Marquee.*|Presence|ScrollArea.*|Show|SimpleGrid|SkipNav.*|Spacer|Span|Splitter.*|Square|Stack.*|Sticky|Strong|Theme|VisuallyHidden|Wrap.*)$/,
}
// Popups that open with an animation the gallery must catch: antd zooms and slides them in
const OPENING: Record<string, string[]> = { antd: ['Popover', 'Tooltip', 'Dropdown'] }
const PACKAGES = {
  antd: 'antd',
  mui: '@mui/material',
  mantine: '@mantine/core',
  chakra: '@chakra-ui/react',
}

async function openGallery(browser: Browser, baseURL: string | undefined, mode: string) {
  const context = await browser.newContext({ baseURL })
  await context.addInitScript(
    ([key, value]) => localStorage.setItem(key, value),
    [STORAGE_KEY, mode],
  )
  const page = await context.newPage()
  return { context, page }
}

async function show(page: Page, path: string) {
  await page.goto(path)
  await page.locator('[data-gallery]').first().waitFor({ state: 'attached' })
  // popups open with an animation
  await page.waitForTimeout(700)
}

async function problemsOf(page: Page, mode: string, path: string): Promise<string[]> {
  await show(page, path)
  if (process.env.SHOTS) {
    const file = `${LIB}-${mode}${path.replace(/\W+/g, '-')}.png`
    const fullPage = !path.includes('only')
    await page.screenshot({ path: `${process.env.SHOTS}/${file}`, fullPage })
  }

  const problems = await page.evaluate(() => window.__measure())

  return problems.map(problem => `${mode}: ${problem}`)
}

// a popup reads no worse while it opens than at rest; one of OPENING must be caught opening
async function openingProblemsOf(page: Page, mode: string, name: string): Promise<string[]> {
  const { frames, problems } = await page.evaluate(() => window.__opening())
  const missed = OPENING[LIB]?.includes(name) && frames === 0
  return [...problems, ...(missed ? [`${name}: not caught opening`] : [])].map(
    problem => `${mode}: ${problem}`,
  )
}

const matches = (known: { problem: RegExp }[], line: string) =>
  known.some(entry => entry.problem.test(line))

test('every component is readable and its controls stand out, in light and dark', async ({
  browser,
  baseURL,
}) => {
  test.setTimeout(180_000)
  const problems: string[] = []
  const errors: string[] = []
  for (const mode of ['light', 'dark']) {
    const { context, page } = await openGallery(browser, baseURL, mode)
    page.on('pageerror', error => errors.push(String(error).slice(0, 200)))
    problems.push(...(await problemsOf(page, mode, '/gallery')))
    for (const name of await page.evaluate(() => window.__overlays)) {
      problems.push(...(await problemsOf(page, mode, `/gallery?only=${name}`)))
      problems.push(...(await openingProblemsOf(page, mode, name)))
    }

    await context.close()
  }

  const known = KNOWN[LIB]
  expect(errors, 'errors in the page').toEqual([])
  const isGone = (entry: { problem: RegExp }) => !problems.some(line => entry.problem.test(line))
  expect(problems.filter(problem => !matches(known, problem))).toEqual([])
  const fixed = known.filter(isGone)
  expect(fixed, 'known problems that are gone').toEqual([])
})

test('the gallery shows every component the library exports', async () => {
  const exported = await import(PACKAGES[LIB as keyof typeof PACKAGES])
  const source = readFileSync(
    new URL(`./fixtures/vite/src/gallery/${LIB}.tsx`, import.meta.url),
    'utf8',
  )
  const isComponent = (name: string) =>
    /^[A-Z][a-z]/.test(name) &&
    ['function', 'object'].includes(typeof exported[name]) &&
    !/Context|Provider|Classes$|^Use/.test(name)
  const names = Object.keys(exported).filter(isComponent)
  const shown = names.filter(name => new RegExp(`<${name}\\b`).test(source))
  // a compound part (AccordionItem) comes with its component; antd exports no parts
  const isPart = (name: string) => LIB !== 'antd' && shown.some(root => name.startsWith(root))
  const missing = names.filter(
    name => !shown.includes(name) && !isPart(name) && !UNSEEN[LIB].test(name),
  )
  expect(missing, 'add them to the gallery, or to UNSEEN').toEqual([])
})

/** :hover or :active on every element at once; Chromium only (DevTools protocol). */
async function forceStates(context: BrowserContext, page: Page, states: string[]) {
  const devtools = await context.newCDPSession(page)
  await devtools.send('DOM.enable')
  await devtools.send('CSS.enable')
  const { root } = await devtools.send('DOM.getDocument', { depth: 0 })
  const query = { nodeId: root.nodeId, selector: 'main *' }
  const { nodeIds } = await devtools.send('DOM.querySelectorAll', query)
  for (const nodeId of nodeIds) {
    // an element can be gone by now: MUI removes its ripples
    const force = { nodeId, forcedPseudoClasses: states }
    await devtools.send('CSS.forcePseudoState', force).catch(() => {})
  }

  return () => devtools.detach()
}

async function pointerProblems(context: BrowserContext, page: Page): Promise<string[]> {
  const problems: string[] = []
  for (const states of [['hover'], ['hover', 'active']]) {
    const release = await forceStates(context, page, states)
    const found = await page.evaluate(minimum => window.__measure(minimum), MIN_UNDER_POINTER)
    problems.push(...found.map(problem => `${states.at(-1)} ${problem}`))
    await release()
  }

  return problems
}

const NO_TRANSITIONS = '*, *::before, *::after { transition: none !important }'

async function focusAfter(page: Page, key: string) {
  await page.keyboard.press(key)
  // libraries in JS set their focus class a tick later
  await page.waitForTimeout(50)
  return page.evaluate(() => window.__focus())
}

async function focusProblems(page: Page, stops = FOCUS_STOPS): Promise<string[]> {
  await page.evaluate(() => window.__rest())
  const problems = new Set<string>()
  for (let stop = 0; stop < stops; stop++) {
    let problem = await focusAfter(page, TAB)
    if (problem && SHOWN_BY_ARROW.test(problem)) {
      problem = await focusAfter(page, 'ArrowDown')
    }
    if (problem) {
      problems.add(`focus ${problem}`)
    }
  }

  return [...problems]
}

async function overlayFocusProblems(page: Page): Promise<string[]> {
  const problems: string[] = []
  for (const name of await page.evaluate(() => window.__overlays)) {
    await show(page, `/gallery?only=${name}`)
    await page.addStyleTag({ content: NO_TRANSITIONS })
    problems.push(...(await focusProblems(page, OVERLAY_STOPS)))
  }

  return problems
}

async function inBothModes(
  browser: Browser,
  baseURL: string | undefined,
  find: (context: BrowserContext, page: Page) => Promise<string[]>,
) {
  const problems: string[] = []
  for (const mode of ['light', 'dark']) {
    const { context, page } = await openGallery(browser, baseURL, mode)
    await show(page, '/gallery')
    await page.addStyleTag({ content: NO_TRANSITIONS })
    problems.push(...(await find(context, page)).map(problem => `${mode}: ${problem}`))
    await context.close()
  }

  const known = [...KNOWN[LIB], ...KNOWN_STATES[LIB]]
  return problems.filter(problem => !matches(known, problem))
}

test('every control shows keyboard focus, in the page and in each overlay', async ({
  browser,
  baseURL,
}) => {
  test.setTimeout(240_000)
  const find = async (_context: BrowserContext, page: Page) => [
    ...(await focusProblems(page)),
    ...(await overlayFocusProblems(page)),
  ]
  expect(await inBothModes(browser, baseURL, find)).toEqual([])
})

test('text stays readable under the pointer', async ({ browser, baseURL, browserName }) => {
  test.skip(browserName !== 'chromium', 'forces :hover through the DevTools protocol')
  test.setTimeout(120_000)
  expect(await inBothModes(browser, baseURL, pointerProblems)).toEqual([])
})

async function useTheme(env: Record<string, string> = {}) {
  expect(regenerate(env)).toBe(0)
  // the dev server sees the new files a moment later
  await new Promise(done => setTimeout(done, 1500))
}

for (const [name, theme] of Object.entries(THEMES)) {
  test(`the ${name} theme is as readable as the default one`, async ({ browser, baseURL }) => {
    test.setTimeout(120_000)
    await useTheme({ THEME: JSON.stringify(theme) })
    const problems: string[] = []
    for (const mode of ['light', 'dark']) {
      const { context, page } = await openGallery(browser, baseURL, mode)
      problems.push(...(await problemsOf(page, mode, '/gallery')))
      await context.close()
    }

    expect(problems.filter(problem => !matches(KNOWN[LIB], problem))).toEqual([])
  })
}

test.afterAll(() => useTheme())
