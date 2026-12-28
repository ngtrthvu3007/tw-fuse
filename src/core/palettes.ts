// Reads the project's own tailwindcss/theme.css, so palettes match its Tailwind version
import { STEPS, type Scale, type Step } from '../types.ts'
import {
  CHANNEL_MAX,
  linearRgb,
  normalizeHex,
  PERCENT,
  SRGB,
  toHexByte,
  type Rgb,
} from './contrast.ts'
import { PX_PER_REM } from './css.ts'

const COLOR_VAR = /--color-([a-z]+)-(\d+):\s*oklch\(([\d.]+)%\s+([\d.]+)\s+([\d.]+|none)\)/g
const FONT_SANS = /--font-sans:\s*([^;]+);/
const BREAKPOINT = /--breakpoint-([\w-]+):\s*([\d.]+)rem;/g
const WHITESPACE_RUN = /\s+/g
const HALF_TURN_DEGREES = 180
const CUBE = 3
const FULL_TURN_DEGREES = 360
const MIDDLE_STEP: Step = '500'
const GAMUT_SEARCH_STEPS = 16
const GAMUT_EPSILON = 1e-4

// Björn Ottosson's OKLab reference matrices: OKLab → LMS (before cubing), then LMS → linear sRGB
type OklabWeights = { lightness: number; greenRed: number; blueYellow: number }
type LmsWeights = { long: number; medium: number; short: number }
const OKLAB_TO_LMS: Record<keyof LmsWeights, OklabWeights> = {
  long: { lightness: 1, greenRed: 0.3963377774, blueYellow: 0.2158037573 },
  medium: { lightness: 1, greenRed: -0.1055613458, blueYellow: -0.0638541728 },
  short: { lightness: 1, greenRed: -0.0894841775, blueYellow: -1.291485548 },
}

const LMS_TO_LINEAR_SRGB: LmsWeights[] = [
  { long: 4.0767416621, medium: -3.3077115913, short: 0.2309699292 },
  { long: -1.2684380046, medium: 2.6097574011, short: -0.3413193965 },
  { long: -0.0041960863, medium: -0.7034186147, short: 1.707614701 },
]

// The inverse matrices, linear sRGB → LMS and LMS (after the cube root) → OKLab
const LINEAR_SRGB_TO_LMS: Record<keyof LmsWeights, Rgb> = {
  long: { red: 0.4122214708, green: 0.5363325363, blue: 0.0514459929 },
  medium: { red: 0.2119034982, green: 0.6806995451, blue: 0.1073969566 },
  short: { red: 0.0883024619, green: 0.2817188376, blue: 0.6299787005 },
}

const LMS_TO_OKLAB: Record<keyof OklabWeights, LmsWeights> = {
  lightness: { long: 0.2104542553, medium: 0.793617785, short: -0.0040720468 },
  greenRed: { long: 1.9779984951, medium: -2.428592205, short: 0.4505937099 },
  blueYellow: { long: 0.0259040371, medium: 0.7827717662, short: -0.808675766 },
}

type Oklch = [lightness: number, chroma: number, hue: number]

function encodeChannel(linear: number): string {
  const clipped = Math.min(1, Math.max(0, linear))
  const encoded =
    clipped <= SRGB.encodeThreshold
      ? SRGB.linearSlope * clipped
      : SRGB.scale * clipped ** (1 / SRGB.gamma) - SRGB.offset
  return toHexByte(encoded * CHANNEL_MAX)
}

function oklchToLinear(lightness: number, chroma: number, hue: number): number[] {
  const radians = (hue * Math.PI) / HALF_TURN_DEGREES
  const greenRed = chroma * Math.cos(radians)
  const blueYellow = chroma * Math.sin(radians)
  const cone = (weights: OklabWeights) =>
    (weights.lightness * lightness +
      weights.greenRed * greenRed +
      weights.blueYellow * blueYellow) **
    CUBE
  const lms = {
    long: cone(OKLAB_TO_LMS.long),
    medium: cone(OKLAB_TO_LMS.medium),
    short: cone(OKLAB_TO_LMS.short),
  }

  return LMS_TO_LINEAR_SRGB.map(
    weights => weights.long * lms.long + weights.medium * lms.medium + weights.short * lms.short,
  )
}

// Colours outside sRGB are clipped per channel
export function oklchToHex(lightness: number, chroma: number, hue: number): string {
  return `#${oklchToLinear(lightness, chroma, hue).map(encodeChannel).join('')}`
}

export function hexToOklch(hex: string): Oklch {
  const rgb = linearRgb(hex)
  const cone = (weights: Rgb) =>
    Math.cbrt(weights.red * rgb.red + weights.green * rgb.green + weights.blue * rgb.blue)
  const lms = {
    long: cone(LINEAR_SRGB_TO_LMS.long),
    medium: cone(LINEAR_SRGB_TO_LMS.medium),
    short: cone(LINEAR_SRGB_TO_LMS.short),
  }

  const [lightness, greenRed, blueYellow] = Object.values(LMS_TO_OKLAB).map(
    weights => weights.long * lms.long + weights.medium * lms.medium + weights.short * lms.short,
  )
  const hue = (Math.atan2(blueYellow, greenRed) * HALF_TURN_DEGREES) / Math.PI

  return [
    lightness,
    Math.hypot(greenRed, blueYellow),
    (hue + FULL_TURN_DEGREES) % FULL_TURN_DEGREES,
  ]
}

const inGamut = (lightness: number, chroma: number, hue: number) =>
  oklchToLinear(lightness, chroma, hue).every(
    channel => channel >= -GAMUT_EPSILON && channel <= 1 + GAMUT_EPSILON,
  )

// Lowers the chroma until the colour fits sRGB, keeping lightness and hue
function fitGamut(lightness: number, chroma: number, hue: number): string {
  let [low, high] = [0, chroma]
  if (!inGamut(lightness, chroma, hue)) {
    for (let round = 0; round < GAMUT_SEARCH_STEPS; round++) {
      const middle = (low + high) / 2
      ;[low, high] = inGamut(lightness, middle, hue) ? [middle, high] : [low, middle]
    }
  }

  return oklchToHex(lightness, inGamut(lightness, high, hue) ? high : low, hue)
}

const oklabDistance = ([lightness1, chroma1, hue1]: Oklch, [lightness2, chroma2, hue2]: Oklch) => {
  const point = (chroma: number, hue: number) => [
    chroma * Math.cos((hue * Math.PI) / HALF_TURN_DEGREES),
    chroma * Math.sin((hue * Math.PI) / HALF_TURN_DEGREES),
  ]
  const [[greenRed1, blueYellow1], [greenRed2, blueYellow2]] = [
    point(chroma1, hue1),
    point(chroma2, hue2),
  ]

  return Math.hypot(lightness1 - lightness2, greenRed1 - greenRed2, blueYellow1 - blueYellow2)
}

// The Tailwind palette whose 500 is closest gives the shape: how lightness and chroma move per step
function nearestScale(color: Oklch, palettes: Record<string, Scale>): Oklch[] {
  const scales = Object.values(palettes).map(scale => STEPS.map(step => hexToOklch(scale[step])))
  const middle = STEPS.indexOf(MIDDLE_STEP)
  const distance = (scale: Oklch[]) => oklabDistance(scale[middle], color)

  return scales.reduce((best, scale) => (distance(scale) < distance(best) ? scale : best))
}

/** Eleven steps around one colour at 500; the curve follows the nearest Tailwind palette. */
export function scaleFromColor(hex: string, palettes: Record<string, Scale>): Scale {
  const color = hexToOklch(hex)
  const [lightness, chroma, hue] = color
  const shape = nearestScale(color, palettes)
  const [middleLightness, middleChroma] = shape[STEPS.indexOf(MIDDLE_STEP)]
  // lighter steps are spread over what is left above the colour, darker ones scale towards black
  const stepLightness = (reference: number) =>
    reference > middleLightness
      ? lightness + ((reference - middleLightness) * (1 - lightness)) / (1 - middleLightness)
      : (lightness * reference) / middleLightness
  const stepChroma = (reference: number) =>
    middleChroma > 0 ? (reference * chroma) / middleChroma : chroma
  const steps = STEPS.map((step, index) =>
    step === MIDDLE_STEP
      ? (normalizeHex(hex) ?? hex)
      : fitGamut(stepLightness(shape[index][0]), stepChroma(shape[index][1]), hue),
  )

  return Object.fromEntries(STEPS.map((step, index) => [step, steps[index]])) as Scale
}

function readColorVars(css: string): Record<string, Partial<Scale>> {
  const found: Record<string, Partial<Scale>> = {}
  for (const [, name, step, lightness, chroma, hue] of css.matchAll(COLOR_VAR)) {
    if (!(STEPS as readonly string[]).includes(step)) {
      continue
    }

    found[name] ??= {}
    found[name][step as Step] = oklchToHex(
      Number(lightness) / PERCENT,
      Number(chroma),
      hue === 'none' ? 0 : Number(hue),
    )
  }

  return found
}

export function parseTailwindTheme(css: string): {
  palettes: Record<string, Scale>
  fontSans: string
  breakpoints: Record<string, number>
} {
  const palettes: Record<string, Scale> = {}
  for (const [name, scale] of Object.entries(readColorVars(css))) {
    if (STEPS.every(step => scale[step])) {
      palettes[name] = scale as Scale
    }
  }

  const fontSans = (FONT_SANS.exec(css)?.[1] ?? '').replace(WHITESPACE_RUN, ' ').trim()

  const breakpoints = Object.fromEntries(
    [...css.matchAll(BREAKPOINT)].map(([, name, rem]) => [name, Number(rem) * PX_PER_REM]),
  )

  return { palettes, fontSans, breakpoints }
}
