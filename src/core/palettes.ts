// Reads the project's own tailwindcss/theme.css, so palettes match its Tailwind version
import { STEPS, type Scale, type Step } from '../types.ts'
import { CHANNEL_MAX, HEX_DIGITS, HEX_RADIX, SRGB } from './contrast.ts'

const COLOR_VAR = /--color-([a-z]+)-(\d+):\s*oklch\(([\d.]+)%\s+([\d.]+)\s+([\d.]+|none)\)/g
const FONT_SANS = /--font-sans:\s*([^;]+);/
const WHITESPACE_RUN = /\s+/g
const PERCENT = 100
const HALF_TURN_DEGREES = 180
const CUBE = 3

// Matrices from Björn Ottosson's OKLab reference: OKLab → LMS cone response (before cubing),
// then LMS → linear sRGB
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

function encodeChannel(linear: number): string {
  const clipped = Math.min(1, Math.max(0, linear))
  const encoded =
    clipped <= SRGB.encodeThreshold
      ? SRGB.linearSlope * clipped
      : SRGB.scale * clipped ** (1 / SRGB.gamma) - SRGB.offset
  return Math.round(encoded * CHANNEL_MAX)
    .toString(HEX_RADIX)
    .padStart(HEX_DIGITS, '0')
}

// Colours outside sRGB are clipped per channel
export function oklchToHex(lightness: number, chroma: number, hue: number): string {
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

  const linear = (weights: LmsWeights) =>
    weights.long * lms.long + weights.medium * lms.medium + weights.short * lms.short
  return `#${LMS_TO_LINEAR_SRGB.map(weights => encodeChannel(linear(weights))).join('')}`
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
} {
  const palettes: Record<string, Scale> = {}
  for (const [name, scale] of Object.entries(readColorVars(css))) {
    if (STEPS.every(step => scale[step])) {
      palettes[name] = scale as Scale
    }
  }

  const fontSans = (FONT_SANS.exec(css)?.[1] ?? '').replace(WHITESPACE_RUN, ' ').trim()

  return { palettes, fontSans }
}
