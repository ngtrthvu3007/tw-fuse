// Aliases under `color` are roles, step groups are palettes; primary / danger / gray may be either
import { CHANNEL_MAX, HEX_DIGITS, HEX_RADIX } from './contrast.ts'
import { PX_PER_REM } from './css.ts'
import {
  MODES,
  STEPS,
  type Issue,
  type OverrideMap,
  type PaletteInput,
  type ThemeInput,
} from '../types.ts'

type Node = Record<string, unknown>
type Report = (path: string, message: string) => void
type RoleKey = (typeof ROLE_KEYS)[number]
type RadiusKey = (typeof RADIUS_KEYS)[number]

const ROLE_KEYS = ['primary', 'danger', 'gray'] as const
const PALETTE_KEYS = new Set<string>(ROLE_KEYS)
const RADIUS_KEYS = ['sm', 'md', 'lg'] as const
const ALIAS = /^\{([\w.-]+)\}$/
const COLOR_GROUP_PREFIX = /^color\./
const DIMENSION = /^([\d.]+)(px|rem)$/
const WHITESPACE = /\s/
const RGB_CHANNEL_COUNT = 3

const isObject = (value: unknown): value is Node =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isToken = (value: unknown): value is Node => isObject(value) && '$value' in value
const children = (group: Node) => Object.entries(group).filter(([key]) => !key.startsWith('$'))
const isStepGroup = (value: unknown): value is Node =>
  isObject(value) &&
  !isToken(value) &&
  children(value).some(([key]) => (STEPS as readonly string[]).includes(key))

const childPath = (path: string, key: string) => (path ? `${path}.${key}` : key)

function refuseJsonPointers(node: unknown, path: string, report: Report): void {
  if (!isObject(node)) {
    return
  }

  if ('$ref' in node) {
    report(path, 'use {alias} references; JSON Pointer $ref is not supported')
  }

  for (const [key, child] of Object.entries(node)) {
    refuseJsonPointers(child, childPath(path, key), report)
  }
}

const componentsToHex = (components: unknown[]) =>
  `#${components
    .map(component =>
      Math.round(Number(component) * CHANNEL_MAX)
        .toString(HEX_RADIX)
        .padStart(HEX_DIGITS, '0'),
    )
    .join('')}`

function readColorObject(value: Node, path: string, report: Report): string | null {
  if (value.colorSpace !== 'srgb') {
    report(path, `sRGB only; got colour space '${String(value.colorSpace)}'`)
    return null
  }

  if (typeof value.alpha === 'number' && value.alpha !== 1) {
    report(path, 'colours with alpha are not supported')
    return null
  }

  if (typeof value.hex === 'string') {
    return value.hex
  }

  const { components } = value
  if (Array.isArray(components) && components.length === RGB_CHANNEL_COUNT) {
    return componentsToHex(components)
  }

  report(path, 'expected a #rrggbb string or a DTCG sRGB colour object')

  return null
}

function readColor(value: unknown, path: string, report: Report): string | null {
  if (typeof value === 'string') {
    return value
  }

  if (isObject(value)) {
    return readColorObject(value, path, report)
  }

  report(path, 'expected a #rrggbb string or a DTCG sRGB colour object')

  return null
}

function dimensionParts(value: unknown): string[] {
  if (typeof value === 'string') {
    return DIMENSION.exec(value)?.slice(1) ?? []
  }

  if (isObject(value)) {
    return [String(value.value), String(value.unit)]
  }

  return []
}

function readDimension(value: unknown, path: string, report: Report): number | null {
  const [amount, unit] = dimensionParts(value)
  if (amount === undefined || (unit !== 'px' && unit !== 'rem') || Number.isNaN(Number(amount))) {
    report(path, 'expected a dimension in px or rem')
    return null
  }

  return unit === 'rem' ? Number(amount) * PX_PER_REM : Number(amount)
}

function readScale(group: Node, path: string, report: Report): Record<string, string> {
  const scale: Record<string, string> = {}
  for (const [step, token] of children(group)) {
    const hex = isToken(token) ? readColor(token.$value, `${path}.${step}`, report) : null
    if (hex) {
      scale[step] = hex
    }
  }

  return scale
}

// {color.brand} → the file's own step group, else a Tailwind palette name
function readPaletteRef(
  value: unknown,
  path: string,
  colorGroup: Node,
  report: Report,
): PaletteInput | null {
  const name =
    typeof value === 'string'
      ? (ALIAS.exec(value)?.[1] ?? value).replace(COLOR_GROUP_PREFIX, '')
      : null
  if (!name) {
    report(path, 'expected {color.<palette>} or a Tailwind palette name')
    return null
  }

  const group = colorGroup[name]

  return isStepGroup(group) ? readScale(group, `color.${name}`, report) : name
}

function readColors(colorGroup: Node, theme: ThemeInput, report: Report): void {
  const colors: Record<string, PaletteInput> = {}
  for (const [key, node] of children(colorGroup)) {
    const path = `color.${key}`
    const isRole = PALETTE_KEYS.has(key)
    if (isToken(node)) {
      const ref = readPaletteRef(node.$value, path, colorGroup, report)
      if (ref === null) {
        continue
      }

      if (isRole) {
        theme[key as RoleKey] = ref
      } else {
        colors[key] = ref
      }
    } else if (isRole && isStepGroup(node)) {
      theme[key as RoleKey] = readScale(node, path, report)
    }
  }

  if (Object.keys(colors).length) {
    theme.colors = colors
  }
}

function readRadius(group: Node, report: Report): Partial<Record<RadiusKey, number>> {
  const radius: Partial<Record<RadiusKey, number>> = {}
  for (const [key, token] of children(group)) {
    if (!(RADIUS_KEYS as readonly string[]).includes(key)) {
      report(`radius.${key}`, 'expected sm, md or lg')
      continue
    }

    const px = isToken(token) ? readDimension(token.$value, `radius.${key}`, report) : null
    if (px !== null) {
      radius[key as RadiusKey] = px
    }
  }

  return radius
}

function readZ(group: Node, report: Report): Record<string, number> {
  const layers: Record<string, number> = {}
  for (const [key, token] of children(group)) {
    if (isToken(token) && typeof token.$value === 'number') {
      layers[key] = token.$value
    } else {
      report(`z.${key}`, 'expected a number')
    }
  }

  return layers
}

function readFocus(group: Node, report: Report): Record<string, number> {
  const focus: Record<string, number> = {}
  for (const [key, token] of children(group)) {
    const px = isToken(token) ? readDimension(token.$value, `focus.${key}`, report) : null
    if (px !== null) {
      focus[key] = px
    }
  }

  return focus
}

// A family name with a space needs quotes in CSS
const readFontStack = (value: unknown) =>
  Array.isArray(value)
    ? value
        .map(family => (WHITESPACE.test(String(family)) ? `"${family}"` : String(family)))
        .join(', ')
    : String(value)

function readOverrideValue(token: unknown, path: string, report: Report): string | null {
  if (!isToken(token)) {
    return null
  }

  const alias = typeof token.$value === 'string' ? ALIAS.exec(token.$value)?.[1] : undefined

  return alias ? alias.replace(COLOR_GROUP_PREFIX, '') : readColor(token.$value, path, report)
}

function readOverrideSet(node: Node, path: string, report: Report): Record<string, string> {
  const set: Record<string, string> = {}
  for (const [name, token] of children(node)) {
    const value = readOverrideValue(token, `${path}.${name}`, report)
    if (value) {
      set[name] = value
    }
  }

  return set
}

function readOverrideMode(group: Node, path: string, report: Report): OverrideMap {
  const map: OverrideMap = {}
  for (const [key, node] of children(group)) {
    if (isToken(node)) {
      const value = readOverrideValue(node, `${path}.${key}`, report)
      if (value) {
        map[key] = value
      }
    } else if (isObject(node)) {
      map[key] = readOverrideSet(node, `${path}.${key}`, report)
    }
  }

  return map
}

function readOverride(group: Node, report: Report): ThemeInput['override'] {
  const override: { light?: OverrideMap; dark?: OverrideMap } = {}
  for (const mode of MODES) {
    const modeGroup = group[mode]
    if (isObject(modeGroup)) {
      override[mode] = readOverrideMode(modeGroup, `override.${mode}`, report)
    }
  }

  return override
}

// Groups in file order, so issues come out in the order a reader meets them
function readGroups(json: Node, report: Report): ThemeInput {
  const theme: ThemeInput = {}
  readColors(isObject(json.color) ? json.color : {}, theme, report)
  if (isObject(json.radius)) {
    theme.radius = readRadius(json.radius, report)
  }

  if (isObject(json.z)) {
    theme.z = readZ(json.z, report)
  }

  if (isObject(json.focus)) {
    theme.focus = readFocus(json.focus, report)
  }

  if (isToken(json.spacing)) {
    const px = readDimension(json.spacing.$value, 'spacing', report)
    if (px !== null) {
      theme.spacing = px
    }
  }

  if (isObject(json.font) && isToken(json.font.sans)) {
    theme.font = readFontStack(json.font.sans.$value)
  }

  if (isObject(json.override)) {
    theme.override = readOverride(json.override, report)
  }

  return theme
}

export function readDtcg(json: unknown): { theme: ThemeInput; issues: Issue[] } {
  if (!isObject(json)) {
    const issue: Issue = {
      level: 'error',
      path: '',
      message: 'the DTCG file must be a JSON object',
    }

    return { theme: {}, issues: [issue] }
  }

  const issues: Issue[] = []
  const report: Report = (path, message) => issues.push({ level: 'error', path, message })

  refuseJsonPointers(json, '', report)

  const theme = readGroups(json, report)

  return { theme, issues }
}
