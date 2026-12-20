export type Mode = 'light' | 'dark'
export const MODES: readonly Mode[] = ['light', 'dark']

export type Plain = Record<string, unknown>
export const isPlain = (value: unknown): value is Plain =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

export const STEPS = [
  '50',
  '100',
  '200',
  '300',
  '400',
  '500',
  '600',
  '700',
  '800',
  '900',
  '950',
] as const

export type Step = (typeof STEPS)[number]

export type Scale = Record<Step, string>

/** A palette name (Tailwind's 'indigo' or one of `palettes`), one '#hex' colour, or 11 steps. */
export type PaletteInput = string | Partial<Record<Step | number, string>>

export type ZScale = {
  sticky: number
  modal: number
  popover: number
  toast: number
  tooltip: number
}

export type ColorSet = {
  DEFAULT: string
  foreground: string
  hover: string
  active: string
  subtle: string
}

export type Neutral = {
  background: string
  foreground: string
  surface: string
  muted: string
  mutedForeground: string
  border: string
  input: string
  ring: string
  disabledForeground: string
}

/** Replaces what the picking rule chose. Values are 'gray.300' (palette.step) or '#rrggbb'. */
export type OverrideMap = Record<string, string | Partial<ColorSet>>

/** duration in ms; easing: a CSS timing function */
export type Motion = { duration: number; easing: string }

export interface ThemeInput {
  primary?: PaletteInput
  danger?: PaletteInput
  gray?: PaletteInput
  colors?: Record<string, PaletteInput>
  /** your own palettes by name, each 11 steps or one '#hex' colour at 500; roles use the name */
  palettes?: Record<string, string | Partial<Record<Step | number, string>>>
  /** px; a number sets md, sm / lg become its neighbours on Tailwind's radius scale */
  radius?: number | Partial<{ sm: number; md: number; lg: number }>
  font?: string
  z?: Partial<ZScale>
  focus?: Partial<{ width: number; offset: number }>
  spacing?: number
  /** the library's transitions and Tailwind's default one; a key left out keeps the library's */
  motion?: Partial<Motion>
  override?: { light?: OverrideMap; dark?: OverrideMap }
}

export type Issue = { level: 'error' | 'warning'; path: string; message: string }

export interface ResolvedTokens {
  palettes: Record<string, Scale>
  // the palettes that are not Tailwind's: their steps become classes
  ownPalettes: string[]
  palette: Record<string, string>
  color: Record<Mode, { neutral: Neutral; sets: Record<string, ColorSet> }>
  step: Record<Mode, Record<string, Step>>
  radius: { sm: number; md: number; lg: number }
  focus: { width: number; offset: number }
  spacing: number
  font: { sans: string }
  z: ZScale
  // only when the theme sets it: each library otherwise keeps its own
  motion?: Motion
  // what Tailwind's default transition runs at: theme.motion, else the library's, else Tailwind's own
  transition: Motion
  /** px by name: where sm: / md: switch (Tailwind's, or the library's with breakpoints: 'library') */
  breakpoints: Record<string, number>
  extensions: Record<string, unknown>
}

// What is resolved so far: a mode or a colour that failed is missing
export type DraftTokens = Omit<ResolvedTokens, 'color' | 'step'> & {
  color: Partial<ResolvedTokens['color']>
  step: Partial<Record<Mode, Partial<Record<string, Step>>>>
}

export type Tokens = {
  color: Neutral & Record<string, string | ColorSet>
  radius: { sm: number; md: number; lg: number }
  z: ZScale
  focus: { width: number; offset: number }
  spacing: number
  font: { sans: string }
  motion: Motion
  breakpoints: Record<string, number>
}
