import { contrast } from './contrast.ts'
import { STEPS, type ColorSet, type Mode, type Neutral, type Scale, type Step } from '../types.ts'

const MIN_CONTRAST = {
  text: 4.5, // WCAG 2.2 SC 1.4.3
  nonText: 3, // WCAG 2.2 SC 1.4.11: control boundaries, focus indicators
}
// Radix step semantics: hover = next step, pressed = two steps on
const STATE_OFFSETS = { base: 0, hover: 1, active: 2 }
export const WHITE = '#ffffff'
const MIDDLE_STEP: Step = '500'
const DARK_TEXT_STEP: Step = '950'

const NEUTRAL_STEPS: Record<Mode, Record<string, Step>> = {
  light: {
    background: '50',
    foreground: '900',
    muted: '100',
    border: '200',
    disabled: '400',
    subtle: '50',
  },
  dark: {
    background: '950',
    surface: '900',
    foreground: '50',
    muted: '800',
    border: '800',
    disabled: '600',
    subtle: '950',
  },
}

type Page = { background: string; surface: string }

// hover / active move away from the surface: darker in light mode, lighter in dark mode
const awayFromSurface = (mode: Mode) => (mode === 'light' ? 1 : -1)
const shiftStep = (step: Step, by: number): Step =>
  STEPS[Math.min(STEPS.length - 1, Math.max(0, STEPS.indexOf(step) + by))]

const contrastOnPage = (color: string, page: Page) =>
  Math.min(contrast(color, page.background), contrast(color, page.surface))

/** Steps by distance from 500; a tie goes to the step away from the surface. */
export function stepOrder(mode: Mode): Step[] {
  const middle = STEPS.indexOf(MIDDLE_STEP)
  const distance = (step: Step) => Math.abs(STEPS.indexOf(step) - middle)

  return [...STEPS].sort((first, second) => {
    const closer = distance(first) - distance(second)
    if (closer !== 0) {
      return closer
    }

    return (STEPS.indexOf(second) - STEPS.indexOf(first)) * awayFromSurface(mode)
  })
}

export function pageColors(gray: Scale, mode: Mode): Page {
  const steps = NEUTRAL_STEPS[mode]
  const surface = mode === 'light' ? WHITE : gray[steps.surface]

  return { background: gray[steps.background], surface }
}

export function pickColorSet(
  scale: Scale,
  mode: Mode,
  page: Page,
): { step: Step; set: ColorSet } | null {
  for (const step of stepOrder(mode)) {
    // DEFAULT is also coloured text, so it must be readable on the page
    if (contrastOnPage(scale[step], page) < MIN_CONTRAST.text) {
      continue
    }

    const [base, hover, active] = Object.values(STATE_OFFSETS).map(
      offset => scale[shiftStep(step, offset * awayFromSurface(mode))],
    )

    const foreground = [WHITE, scale[DARK_TEXT_STEP]].find(text =>
      [base, hover, active].every(background => contrast(background, text) >= MIN_CONTRAST.text),
    )

    if (!foreground) {
      continue
    }

    const subtle = scale[NEUTRAL_STEPS[mode].subtle]

    return { step, set: { DEFAULT: base, foreground, hover, active, subtle } }
  }

  return null
}

export function pickNeutral(
  gray: Scale,
  mode: Mode,
): { neutral: Omit<Neutral, 'ring'>; steps: { mutedForeground: Step; input: Step } } | null {
  const page = pageColors(gray, mode)
  const steps = NEUTRAL_STEPS[mode]
  const muted = gray[steps.muted]
  const readable = (step: Step, minimum: number) => contrastOnPage(gray[step], page) >= minimum
  // shadcn puts text-muted-foreground on bg-muted too
  const mutedForeground = stepOrder(mode).find(
    step => readable(step, MIN_CONTRAST.text) && contrast(gray[step], muted) >= MIN_CONTRAST.text,
  )

  const input = stepOrder(mode).find(step => readable(step, MIN_CONTRAST.nonText))
  if (!mutedForeground || !input) {
    return null
  }

  return {
    neutral: {
      ...page,
      foreground: gray[steps.foreground],
      muted,
      mutedForeground: gray[mutedForeground],
      border: gray[steps.border],
      input: gray[input],
      disabledForeground: gray[steps.disabled],
    },
    steps: { mutedForeground, input },
  }
}
