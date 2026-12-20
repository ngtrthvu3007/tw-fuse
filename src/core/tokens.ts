import { normalizeHex } from './contrast.ts'
import { scaleFromColor } from './palettes.ts'
import { pageColors, pickColorSet, pickNeutral } from './pick.ts'
import {
  MODES,
  STEPS,
  type ColorSet,
  type DraftTokens,
  type Issue,
  type Mode,
  type Motion,
  type Neutral,
  type OverrideMap,
  type PaletteInput,
  type ResolvedTokens,
  type Scale,
  type Step,
  type ThemeInput,
  type Tokens,
  type ZScale,
} from '../types.ts'

const DEFAULT_PALETTES = { primary: 'blue', danger: 'red', gray: 'stone' } as const
const DEFAULT_RADIUS = { sm: 4, md: 6, lg: 8 } // Tailwind v4 --radius-sm/md/lg
const TAILWIND_RADII = Object.values({
  xs: 2,
  sm: 4,
  md: 6,
  lg: 8,
  xl: 12,
  '2xl': 16,
  '3xl': 24,
  '4xl': 32,
})
// Chakra's published scale
const DEFAULT_Z: ZScale = { sticky: 1100, modal: 1400, popover: 1500, toast: 1700, tooltip: 1800 }
const Z_ORDER: (keyof ZScale)[] = ['sticky', 'modal', 'popover', 'toast', 'tooltip']
const DEFAULT_FOCUS = { width: 2, offset: 2 } // WCAG 2.2 SC 2.4.13: at least a 2px perimeter
export const DEFAULT_SPACING = 4 // Tailwind v4 --spacing: 0.25rem
const NEUTRAL_KEYS: (keyof Neutral)[] = [
  'background',
  'foreground',
  'surface',
  'muted',
  'mutedForeground',
  'border',
  'input',
  'ring',
  'disabledForeground',
]

const SET_KEYS: (keyof ColorSet)[] = ['DEFAULT', 'foreground', 'hover', 'active', 'subtle']
const ROLE_COLORS = ['primary', 'danger'] as const
const RESERVED_NAMES = new Set<string>([...NEUTRAL_KEYS, ...ROLE_COLORS, 'gray', 'cssVar'])
const MAX_SUGGESTION_DISTANCE = 2
const THEME_KEYS = [
  'primary',
  'danger',
  'gray',
  'colors',
  'palettes',
  'radius',
  'font',
  'z',
  'focus',
  'spacing',
  'motion',
  'override',
]
const FOCUS_KEYS = ['width', 'offset']
export const MOTION_KEYS = ['duration', 'easing']
// Tailwind's own, for a library without one
const TAILWIND_MOTION: Motion = { duration: 150, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' }
const RADIUS_KEYS = ['sm', 'md', 'lg']
const PALETTE_STEP_REF = /^([a-z][\w-]*)\.(\d+)$/i

type Tailwind = {
  palettes: Record<string, Scale>
  fontSans: string
  breakpoints?: Record<string, number>
}
type Report = (path: string, message: string) => void
type PaletteState = {
  tailwind: Tailwind
  palettes: Record<string, Scale>
  palette: Record<string, string>
  own: string[]
  report: Report
}

function nextEditRow(above: number[], sourceChar: string, target: string, rowIndex: number) {
  const row = [rowIndex]
  for (let column = 1; column <= target.length; column++) {
    const substitution = above[column - 1] + (sourceChar === target[column - 1] ? 0 : 1)
    row.push(Math.min(above[column] + 1, row[column - 1] + 1, substitution))
  }

  return row
}

function editDistance(source: string, target: string): number {
  let row = Array.from({ length: target.length + 1 }, (_, column) => column)
  for (let rowIndex = 1; rowIndex <= source.length; rowIndex++) {
    row = nextEditRow(row, source[rowIndex - 1], target, rowIndex)
  }

  return row[target.length]
}

/** " (did you mean 'x'?)" for the closest known name, or nothing. */
function suggestion(name: string, known: readonly string[]): string {
  // a short name is close to everything: allow fewer edits
  const allowed = Math.min(MAX_SUGGESTION_DISTANCE, Math.floor(name.length / 2))
  const near = known.find(candidate => editDistance(candidate, name) <= allowed)
  return near ? ` (did you mean '${near}'?)` : ''
}

// A misspelt key would otherwise be dropped without a word
export function checkKeys(value: unknown, known: readonly string[], path: string, warn: Report) {
  if (typeof value !== 'object' || value === null) {
    return
  }

  const unknown = Object.keys(value).filter(key => !key.startsWith('$') && !known.includes(key))
  for (const key of unknown) {
    warn(path ? `${path}.${key}` : key, `unknown key, ignored${suggestion(key, known)}`)
  }
}

function checkThemeKeys(theme: ThemeInput, warn: Report) {
  checkKeys(theme, THEME_KEYS, 'theme', warn)
  checkKeys(theme.radius, RADIUS_KEYS, 'theme.radius', warn)
  checkKeys(theme.z, Z_ORDER, 'theme.z', warn)
  checkKeys(theme.focus, FOCUS_KEYS, 'theme.focus', warn)
  checkKeys(theme.motion, MOTION_KEYS, 'theme.motion', warn)
}

const pickKeys = <Value>(value: Partial<Record<string, Value>> | undefined, keys: string[]) =>
  Object.fromEntries(keys.filter(key => value?.[key] !== undefined).map(key => [key, value?.[key]]))

const CHECKBOX_RADIUS_MAX = 4

/** A checkbox is 16 to 20px: a larger radius turns it into a circle, which reads as a radio. */
export const checkboxRadius = (radius: { sm: number }) => Math.min(radius.sm, CHECKBOX_RADIUS_MAX)

export function radiusFrom(value: ThemeInput['radius']): { sm: number; md: number; lg: number } {
  if (value === undefined) {
    return { ...DEFAULT_RADIUS }
  }

  if (typeof value === 'number') {
    const below = TAILWIND_RADII.filter(radius => radius < value)
    const above = TAILWIND_RADII.filter(radius => radius > value)

    return { sm: below.at(-1) ?? value, md: value, lg: above[0] ?? value }
  }

  return { ...DEFAULT_RADIUS, ...pickKeys(value, RADIUS_KEYS) }
}

function resolveNamedPalette(key: string, name: string, path: string, state: PaletteState) {
  if (state.own.includes(name)) {
    state.palette[key] = name
    return
  }

  const scale = state.tailwind.palettes[name]
  if (!scale) {
    const hint = suggestion(name, Object.keys(state.tailwind.palettes))
    state.report(path, `'${name}' is not a Tailwind palette or one of theme.palettes${hint}`)

    return
  }

  state.palettes[name] = scale
  state.palette[key] = name
}

function readOwnScale(value: Exclude<PaletteInput, string>, path: string, report: Report) {
  const scale: Partial<Scale> = {}
  for (const step of STEPS) {
    const raw = value[step] ?? value[Number(step)]
    if (raw === undefined) {
      report(`${path}.${step}`, `missing step ${step} (a scale needs all 11 steps, 50 … 950)`)
      continue
    }

    const hex = normalizeHex(raw)
    if (hex) {
      scale[step] = hex
    } else {
      report(`${path}.${step}`, `'${raw}' is not a #rgb / #rrggbb colour`)
    }
  }

  return scale
}

// 11 steps, or one hex colour that becomes the 500 of a generated scale
function readScaleInput(value: unknown, path: string, state: PaletteState): Scale | null {
  const hex = typeof value === 'string' ? normalizeHex(value) : null
  if (hex) {
    return scaleFromColor(hex, state.tailwind.palettes)
  }

  if (typeof value !== 'object' || value === null) {
    state.report(path, `expected 11 steps or one #hex colour; got ${JSON.stringify(value)}`)
    return null
  }

  const scale = readOwnScale(value, path, state.report)

  return STEPS.every(step => scale[step]) ? (scale as Scale) : null
}

function addOwnPalette(name: string, value: unknown, path: string, state: PaletteState) {
  const scale = readScaleInput(value, path, state)
  if (scale) {
    state.palettes[name] = scale
    state.own.push(name)
  }
}

function resolvePalette(key: string, value: PaletteInput, path: string, state: PaletteState) {
  if (typeof value === 'string' && !normalizeHex(value)) {
    return resolveNamedPalette(key, value, path, state)
  }

  addOwnPalette(key, value, path, state)
  if (state.own.includes(key)) {
    state.palette[key] = key
  }
}

function resolveThemePalettes(theme: ThemeInput, state: PaletteState): string[] {
  for (const [name, value] of Object.entries(theme.palettes ?? {})) {
    addOwnPalette(name, value, `theme.palettes.${name}`, state)
  }

  for (const role of [...ROLE_COLORS, 'gray'] as const) {
    resolvePalette(role, theme[role] ?? DEFAULT_PALETTES[role], `theme.${role}`, state)
  }

  const extras = Object.entries(theme.colors ?? {})
  for (const [name, value] of extras) {
    const path = `theme.colors.${name}`
    if (RESERVED_NAMES.has(name)) {
      state.report(path, `'${name}' is already a tw-fuse name; pick another colour name`)
      continue
    }

    resolvePalette(name, value, path, state)
  }

  const allowed = extras.map(([name]) => name).filter(name => !RESERVED_NAMES.has(name))

  return [...ROLE_COLORS, ...allowed]
}

// z: strictly increasing, so a popover stays above a modal
function checkZOrder(zIndex: ZScale, report: Report): void {
  for (let index = 1; index < Z_ORDER.length; index++) {
    const [lower, upper] = [Z_ORDER[index - 1], Z_ORDER[index]]
    if (!(zIndex[upper] > zIndex[lower])) {
      report(
        `theme.z.${upper}`,
        `must be above z.${lower} (${zIndex[lower]}); got ${zIndex[upper]}`,
      )
    }
  }
}

const colorPath = (name: string) =>
  (ROLE_COLORS as readonly string[]).includes(name) ? `theme.${name}` : `theme.colors.${name}`

type ModeColors = { color: ResolvedTokens['color'][Mode]; step: Record<string, Step> }

function pickModeColors(
  mode: Mode,
  colorNames: string[],
  state: PaletteState,
  grayScale: Scale,
): ModeColors | null {
  const { palettes, palette, report } = state
  const neutral = pickNeutral(grayScale, mode)
  if (!neutral) {
    const message =
      `no step of '${palette.gray}' gives readable secondary text in ${mode} mode; ` +
      'set theme.override'
    report('theme.gray', message)

    return null
  }

  const page = pageColors(grayScale, mode)
  const sets: Record<string, ColorSet> = {}
  const step: Record<string, Step> = {}
  for (const name of colorNames) {
    const scale = palette[name] ? palettes[palette[name]] : undefined
    if (!scale) {
      continue
    }

    const picked = pickColorSet(scale, mode, page)
    if (!picked) {
      const message =
        `no step of '${palette[name]}' is readable as text on the page (4.5:1) ` +
        `with a readable foreground in ${mode} mode; set theme.override`
      report(colorPath(name), message)
      continue
    }

    sets[name] = picked.set
    step[name] = picked.step
  }
  // ring: set after the overrides
  return { color: { neutral: { ...neutral.neutral, ring: '' }, sets }, step }
}

function pickColors(colorNames: string[], state: PaletteState) {
  const color: DraftTokens['color'] = {}
  const step: DraftTokens['step'] = {}
  const grayScale = state.palette.gray ? state.palettes[state.palette.gray] : undefined
  if (!grayScale) {
    return { color, step }
  }

  for (const mode of MODES) {
    const picked = pickModeColors(mode, colorNames, state, grayScale)
    if (!picked) {
      continue
    }

    color[mode] = picked.color
    step[mode] = picked.step
  }

  return { color, step }
}

// override values are 'role.step' (the theme's own colours first, then Tailwind palettes) or a hex
function lookupColor(value: string, state: PaletteState): string | null {
  const hex = normalizeHex(value)
  if (hex) {
    return hex
  }

  const match = PALETTE_STEP_REF.exec(value)
  if (!match) {
    return null
  }

  const [, name, step] = match
  const scale = state.palettes[state.palette[name] ?? name] ?? state.tailwind.palettes[name]

  return scale?.[step as Step] ?? null
}

function overrideSet(
  set: ColorSet,
  value: Partial<ColorSet>,
  path: string,
  state: PaletteState,
): void {
  for (const [name, entry] of Object.entries(value)) {
    const isSetKey = SET_KEYS.includes(name as keyof ColorSet) && typeof entry === 'string'
    const hex = isSetKey ? lookupColor(entry, state) : null
    if (hex) {
      set[name as keyof ColorSet] = hex
    } else {
      const names = SET_KEYS.join(', ')
      state.report(
        `${path}.${name}`,
        `expected one of ${names} with 'palette.step' or a hex colour`,
      )
    }
  }
}

function overrideEntry(
  colors: ResolvedTokens['color'][Mode],
  [key, value]: [string, OverrideMap[string]],
  path: string,
  state: PaletteState,
): void {
  if ((NEUTRAL_KEYS as string[]).includes(key)) {
    const hex = typeof value === 'string' ? lookupColor(value, state) : null
    if (hex) {
      colors.neutral[key as keyof Neutral] = hex
    } else {
      state.report(path, `expected 'palette.step' or a hex colour; got ${JSON.stringify(value)}`)
    }

    return
  }

  const set = colors.sets[key]
  if (!set) {
    return state.report(path, `unknown name '${key}'`)
  }

  if (typeof value === 'string') {
    return state.report(path, `'${key}' is a colour: give its names, e.g. { subtle: 'blue.900' }`)
  }

  overrideSet(set, value, path, state)
}

function applyOverrides(theme: ThemeInput, color: DraftTokens['color'], state: PaletteState) {
  for (const mode of MODES) {
    const map: OverrideMap | undefined = theme.override?.[mode]
    const colors = color[mode]
    if (!map || !colors) {
      continue
    }

    for (const entry of Object.entries(map)) {
      overrideEntry(colors, entry, `theme.override.${mode}.${entry[0]}`, state)
    }
  }
}

// the ring is primary's DEFAULT, read after the overrides so an overridden primary carries it along
function setRings(theme: ThemeInput, color: DraftTokens['color']): void {
  for (const mode of MODES) {
    const colors = color[mode]
    if (colors && !theme.override?.[mode]?.ring) {
      colors.neutral.ring = colors.sets.primary?.DEFAULT ?? ''
    }
  }
}

// An override can move DEFAULT to another step; a hex outside the palette leaves the picked one
function syncSteps(color: DraftTokens['color'], step: DraftTokens['step'], state: PaletteState) {
  for (const mode of MODES) {
    const steps = step[mode] ?? {}
    for (const [name, { DEFAULT }] of Object.entries(color[mode]?.sets ?? {})) {
      const scale = state.palettes[state.palette[name]]
      const picked = steps[name]
      if (picked && scale[picked] !== DEFAULT) {
        steps[name] = STEPS.find(key => scale[key] === DEFAULT) ?? picked
      }
    }
  }
}

// A key the theme leaves out keeps the library's value
function readMotion(theme: ThemeInput, library: Motion, report: Report): Motion | undefined {
  if (!theme.motion) {
    return undefined
  }

  const motion = { ...library, ...pickKeys<unknown>(theme.motion, MOTION_KEYS) }
  const { duration, easing } = motion
  if (!(typeof duration === 'number' && Number.isFinite(duration) && duration >= 0)) {
    report('theme.motion.duration', `expected milliseconds (≥ 0); got ${JSON.stringify(duration)}`)
  }

  if (typeof easing !== 'string' || !easing.trim()) {
    report('theme.motion.easing', `expected a CSS timing function; got ${JSON.stringify(easing)}`)
  }

  return motion as Motion
}

type ReadInput = {
  theme: ThemeInput
  tailwind: Tailwind
  extensions?: Record<string, unknown>
  /** the library's transition, for a key theme.motion leaves out */
  motion?: Motion
  /** the library's, with breakpoints: 'library'; Tailwind's otherwise */
  breakpoints?: Record<string, number>
}

// Sizes and motion, with what Tailwind's default transition and its sm: / md: end up following
function scales({ theme, tailwind, motion: library, breakpoints }: ReadInput, report: Report) {
  const motion = readMotion(theme, library ?? TAILWIND_MOTION, report)
  return {
    radius: radiusFrom(theme.radius),
    focus: { ...DEFAULT_FOCUS, ...pickKeys(theme.focus, FOCUS_KEYS) },
    spacing: theme.spacing ?? DEFAULT_SPACING,
    font: { sans: theme.font ?? tailwind.fontSans },
    motion,
    transition: motion ?? library ?? TAILWIND_MOTION,
    breakpoints: { ...(breakpoints ?? tailwind.breakpoints) },
  }
}

export function readTokens(input: ReadInput): {
  tokens?: ResolvedTokens
  draft: DraftTokens
  issues: Issue[]
} {
  const { theme, tailwind } = input
  const issues: Issue[] = []
  const report: Report = (path, message) => issues.push({ level: 'error', path, message })
  const warn: Report = (path, message) => issues.push({ level: 'warning', path, message })
  const state: PaletteState = { tailwind, palettes: {}, palette: {}, own: [], report }

  checkThemeKeys(theme, warn)
  const colorNames = resolveThemePalettes(theme, state)
  const zIndex = { ...DEFAULT_Z, ...pickKeys(theme.z, Z_ORDER) }

  checkZOrder(zIndex, report)

  const { color, step } = pickColors(colorNames, state)
  applyOverrides(theme, color, state)
  setRings(theme, color)
  syncSteps(color, step, state)

  const draft: DraftTokens = {
    palettes: state.palettes,
    ownPalettes: state.own,
    palette: state.palette,
    color,
    step,
    ...scales(input, report),
    z: zIndex,
    extensions: input.extensions ?? {},
  }
  if (issues.some(issue => issue.level === 'error')) {
    return { draft, issues }
  }

  // no error means every mode and colour resolved
  return { draft, issues, tokens: draft as ResolvedTokens }
}

export function hookTokens(tokens: ResolvedTokens, mode: Mode): Tokens {
  return {
    color: { ...tokens.color[mode].neutral, ...tokens.color[mode].sets },
    radius: { ...tokens.radius },
    z: { ...tokens.z },
    focus: { ...tokens.focus },
    spacing: tokens.spacing,
    font: { ...tokens.font },
    motion: { ...tokens.transition },
    breakpoints: { ...tokens.breakpoints },
  }
}
