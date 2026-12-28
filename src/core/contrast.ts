const SHORT_HEX = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i
const LONG_HEX = /^#[0-9a-f]{6}$/i
export const HEX_RADIX = 16
export const CHANNEL_MAX = 255
const CHANNEL_OFFSETS = { red: 1, green: 3, blue: 5 }
export const HEX_DIGITS = 2

// one 0–255 channel as two hex digits
export const toHexByte = (channel: number) =>
  Math.round(channel).toString(HEX_RADIX).padStart(HEX_DIGITS, '0')

// sRGB transfer function (IEC 61966-2-1)
export const SRGB = {
  linearSlope: 12.92,
  offset: 0.055,
  scale: 1.055,
  gamma: 2.4,
  decodeThreshold: 0.04045,
  encodeThreshold: 0.0031308,
}

const LUMINANCE_WEIGHTS = { red: 0.2126, green: 0.7152, blue: 0.0722 }
const FLARE = 0.05
export const PERCENT = 100

export function normalizeHex(value: string): string | null {
  const trimmed = value.trim()
  const short = SHORT_HEX.exec(trimmed)
  if (short) {
    const [, red, green, blue] = short
    return `#${red}${red}${green}${green}${blue}${blue}`.toLowerCase()
  }

  return LONG_HEX.test(trimmed) ? trimmed.toLowerCase() : null
}

function linearChannel(hex: string, offset: number): number {
  const encoded = parseInt(hex.slice(offset, offset + HEX_DIGITS), HEX_RADIX) / CHANNEL_MAX
  if (encoded <= SRGB.decodeThreshold) {
    return encoded / SRGB.linearSlope
  }

  return ((encoded + SRGB.offset) / SRGB.scale) ** SRGB.gamma
}

export type Rgb = { red: number; green: number; blue: number }

export const linearRgb = (hex: string): Rgb => ({
  red: linearChannel(hex, CHANNEL_OFFSETS.red),
  green: linearChannel(hex, CHANNEL_OFFSETS.green),
  blue: linearChannel(hex, CHANNEL_OFFSETS.blue),
})

export function luminance(hex: string): number {
  const { red, green, blue } = linearRgb(hex)
  return (
    LUMINANCE_WEIGHTS.red * red + LUMINANCE_WEIGHTS.green * green + LUMINANCE_WEIGHTS.blue * blue
  )
}

export function contrast(first: string, second: string): number {
  const [lighter, darker] = [luminance(first), luminance(second)].sort(
    (left, right) => right - left,
  )

  return (lighter + FLARE) / (darker + FLARE)
}

/** The first colour with `percent` of the second mixed in, like color-mix(in srgb). */
export function mix(first: string, second: string, percent: number): string {
  const channels = Object.values(CHANNEL_OFFSETS).map(offset => {
    const [one, other] = [first, second].map(hex =>
      parseInt(hex.slice(offset, offset + HEX_DIGITS), HEX_RADIX),
    )
    return toHexByte(one + ((other - one) * percent) / PERCENT)
  })

  return `#${channels.join('')}`
}
