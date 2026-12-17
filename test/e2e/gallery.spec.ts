// Every component of the library under test, in light and dark: readable text, controls that stand out, checkboxes
// that look like checkboxes. src/gallery/<lib>.tsx of the Vite fixture holds the components, measure.ts the rules.
import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { LIB, STORAGE_KEY } from './probe'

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
    { problem: /Progress: "\w{4}"/, why: 'Progress.Label picks its colour in JS, from light mode' },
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
// Not in the gallery: nothing of their own to see
const UNSEEN: Record<string, RegExp> = {
  antd: /^(BorderBeam|Listy|BackTop|Grid)$/,
  mui: /^(Box|ButtonBase|ClickAwayListener|Collapse|Container|CssBaseline|Fade|GlobalStyles|FilledInput|FormControlLabel|FormGroup|FormLabelRoot|Grow|Icon|InitColorSchemeScript|ListItemSecondaryAction|MenuList|ModalManager|NoSsr|OutlinedInput|Portal|ScopedCssBaseline|Slide|Stack|StepButton|StepConnector|StepIcon|SvgIcon|SwipeableDrawer|TabScrollButton|TableContainer|TextareaAutosize|Unstable_TrapFocus|Zoom)$/,
  mantine:
    /^(AlphaSlider|AspectRatio|BackgroundImage|Box|Center|CheckIcon|CloseIcon|Collapse|ColorSchemeScript|Combobox.*|Container|CopyButton|FileButton|FlatTreeNode|Flex|Floating\w+|FocusTrap.*|Grid.*|Group|HueSlider|Image|InlineStyles|Input.*|Marquee|Mention|NativeScrollArea|NumberFormatter|OptionalPortal|OptionsDropdown|OverflowList|Overlay|Portal|RemoveScroll|RollingNumber|Scroll.*|SimpleGrid|Space|Splitter.*|Stack|Transition|UnstyledButton|VisuallyHidden)$/,
  chakra:
    /^(AbsoluteCenter|AspectRatio|Bleed|Box|Carousel.*|Center|Circle|ClientOnly|Container|DownloadTrigger|Flex|Float|FloatingPanel.*|FocusTrap|For|Format\w+|Grid.*|Group|Icon|Image|Marquee.*|Presence|ScrollArea.*|Show|SimpleGrid|SkipNav.*|Spacer|Span|Splitter.*|Square|Stack.*|Sticky|Strong|Theme|VisuallyHidden|Wrap.*)$/,
}
const PACKAGES = {
  antd: 'antd',
  mui: '@mui/material',
  mantine: '@mantine/core',
  chakra: '@chakra-ui/react',
}

async function problemsOf(page: Page, mode: string, path: string): Promise<string[]> {
  await page.goto(path)
  await page.locator('[data-gallery]').first().waitFor({ state: 'attached' })
  // popups open with an animation
  await page.waitForTimeout(700)
  if (process.env.SHOTS) {
    const file = `${LIB}-${mode}${path.replace(/\W+/g, '-')}.png`
    await page.screenshot({
      path: `${process.env.SHOTS}/${file}`,
      fullPage: !path.includes('only'),
    })
  }

  const problems = await page.evaluate(() => window.__measure())

  return problems.map(problem => `${mode}: ${problem}`)
}

test('every component is readable and its controls stand out, in light and dark', async ({
  browser,
  baseURL,
}) => {
  test.setTimeout(180_000)
  const problems: string[] = []
  const errors: string[] = []
  for (const mode of ['light', 'dark']) {
    const context = await browser.newContext({ baseURL })
    await context.addInitScript(
      ([key, value]) => localStorage.setItem(key, value),
      [STORAGE_KEY, mode],
    )
    const page = await context.newPage()
    page.on('pageerror', error => errors.push(String(error).slice(0, 200)))
    problems.push(...(await problemsOf(page, mode, '/gallery')))
    for (const name of await page.evaluate(() => window.__overlays)) {
      problems.push(...(await problemsOf(page, mode, `/gallery?only=${name}`)))
    }

    await context.close()
  }

  const known = KNOWN[LIB]
  expect(errors, 'errors in the page').toEqual([])
  const isKnown = (problem: string) => known.some(entry => entry.problem.test(problem))
  const isGone = (entry: { problem: RegExp }) => !problems.some(line => entry.problem.test(line))
  expect(problems.filter(problem => !isKnown(problem))).toEqual([])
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
