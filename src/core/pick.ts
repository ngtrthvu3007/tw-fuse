import { contrast, luminance, mix } from './contrast.ts'
import {
  MODES,
  STEPS,
  type ColorSet,
  type Mode,
  type Neutral,
  type ResolvedTokens,
  type Scale,
  type Step,
} from '../types.ts'

const MIN_CONTRAST = {
  text: 4.5, // WCAG 2.2 SC 1.4.3
  nonText: 3, // WCAG 2.2 SC 1.4.11: control boundaries, focus indicators
  // WCAG exempts disabled text; 3:1 keeps a disabled button's label legible
  disabled: 3,
}
// Radix step semantics: hover = next step, pressed = two steps on
const STATE_OFFSETS = { base: 0, hover: 1, active: 2 }
export const WHITE = '#ffffff'
const MIDDLE_STEP: Step = '500'
const DARK_TEXT_STEP: Step = '950'
const RATIO_DECIMALS = 2
// just under Tailwind's palest 50 on white (yellow, 1.034:1)
const MIN_TINT_CONTRAST = 1.03
const SUBTLE_PERCENT = 10

const NEUTRAL_STEPS: Record<Mode, Record<string, Step>> = {
  light: {
    background: '50',
    foreground: '900',
    muted: '100',
    border: '200',
    subtle: '50',
  },
  dark: {
    background: '950',
    surface: '900',
    foreground: '50',
    muted: '800',
    border: '800',
    subtle: '950',
  },
}

type Page = { background: string; surface: string }

// hover / active move away from the surface: darker in light mode, lighter in dark mode
const awayFromSurface = (mode: Mode) => (mode === 'light' ? 1 : -1)
// from the page outwards: the palest step first
const fromPage = (mode: Mode): Step[] => (mode === 'light' ? [...STEPS] : [...STEPS].reverse())
const shiftStep = (step: Step, by: number): Step =>
  STEPS[Math.min(STEPS.length - 1, Math.max(0, STEPS.indexOf(step) + by))]

const contrastOnPage = (color: string, page: Page) =>
  Math.min(contrast(color, page.background), contrast(color, page.surface))

// Only a tint that is darker (light mode) or lighter (dark mode) than the surface reads as one
function showsOnSurface(tint: string, surface: string, mode: Mode): boolean {
  const [paler, deeper] = mode === 'light' ? [surface, tint] : [tint, surface]
  return luminance(paler) > luminance(deeper) && contrast(tint, surface) >= MIN_TINT_CONTRAST
}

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

    // coloured text also sits on its own tint (text-danger on bg-danger-subtle, antd's Tag)
    const palest = scale[NEUTRAL_STEPS[mode].subtle]
    // a gray 950 is darker than the dark surface
    const subtle = showsOnSurface(palest, page.surface, mode)
      ? palest
      : mix(page.surface, base, SUBTLE_PERCENT)
    if (!foreground || contrast(base, subtle) < MIN_CONTRAST.text) {
      continue
    }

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
  // the palest at 3:1 on the page and on muted, the disabled ground every library uses
  const disabled = fromPage(mode).find(
    step =>
      readable(step, MIN_CONTRAST.disabled) && contrast(gray[step], muted) >= MIN_CONTRAST.disabled,
  )
  if (!mutedForeground || !input || !disabled) {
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
      disabledForeground: gray[disabled],
    },
    steps: { mutedForeground, input },
  }
}

type Pair = { text: string; on: string; minimum: number }

function modePairs({ neutral, sets }: ResolvedTokens['color'][Mode]): Pair[] {
  const pages = ['background', 'surface'] as const
  const onPage = (text: keyof Neutral, minimum: number) => pages.map(on => ({ text, on, minimum }))
  const setPairs = Object.entries(sets).flatMap(([name, set]) => [
    ...[...pages, `${name}.subtle`].map(on => ({
      text: `${name}.DEFAULT`,
      on,
      minimum: MIN_CONTRAST.text,
    })),
    ...['DEFAULT', 'hover', 'active'].map(state => ({
      text: `${name}.foreground`,
      on: `${name}.${state}`,
      minimum: MIN_CONTRAST.text,
    })),
  ])

  return [
    ...onPage('foreground', MIN_CONTRAST.text),
    ...onPage('mutedForeground', MIN_CONTRAST.text),
    { text: 'mutedForeground', on: 'muted', minimum: MIN_CONTRAST.text },
    ...onPage('disabledForeground', MIN_CONTRAST.disabled),
    { text: 'disabledForeground', on: 'muted', minimum: MIN_CONTRAST.disabled },
    ...onPage('input', MIN_CONTRAST.nonText),
    ...onPage('ring', MIN_CONTRAST.nonText),
    ...setPairs,
  ]
}

/** The text and control pairs below WCAG in the final tokens, overrides included. */
export function contrastFailures(tokens: ResolvedTokens): string[] {
  return MODES.flatMap(mode => {
    const { neutral, sets } = tokens.color[mode]
    const valueOf = (name: string) => {
      const [color, key] = name.split('.')
      return key ? sets[color][key as keyof ColorSet] : neutral[color as keyof Neutral]
    }

    return modePairs(tokens.color[mode])
      .map(pair => ({ ...pair, ratio: contrast(valueOf(pair.text), valueOf(pair.on)) }))
      .filter(pair => pair.ratio < pair.minimum)
      .map(
        ({ text, on, minimum, ratio }) =>
          `${mode} ${text} ${valueOf(text)} on ${on} ${valueOf(on)}: ` +
          `${ratio.toFixed(RATIO_DECIMALS)}:1 < ${minimum}:1`,
      )
  })
}

/** The muted and subtle tints that an overridden surface (or tint) leaves invisible or inverted. */
export function hiddenTints(tokens: ResolvedTokens): string[] {
  return MODES.flatMap(mode => {
    const { neutral, sets } = tokens.color[mode]
    const tints = [
      ['muted', neutral.muted],
      ...Object.entries(sets).map(([name, set]) => [`${name}.subtle`, set.subtle]),
    ]
    const side = mode === 'light' ? 'darker' : 'lighter'

    return tints
      .filter(([, tint]) => !showsOnSurface(tint, neutral.surface, mode))
      .map(
        ([name, tint]) =>
          `${mode} ${name} ${tint} on surface ${neutral.surface}: ` +
          `it must be ${side} than the surface to show`,
      )
  })
}

/** Subtle with up to `percent` of the colour mixed in: less where the colour gets hard to read. */
// ponytail: a subtle already at the minimum has no stronger tint; move the text colour too if that matters
export function strongTint(
  { DEFAULT, subtle }: ColorSet,
  percent: number,
  minimum: number,
): string {
  for (let share = percent; share > 0; share--) {
    const tint = mix(subtle, DEFAULT, share)
    if (contrast(DEFAULT, tint) >= minimum) {
      return tint
    }
  }

  return subtle
}
