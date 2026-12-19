import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DTCG_GROUPS, dtcgPath, readDtcg } from '../../../src/core/dtcg.ts'
import { STEPS } from '../../../src/types.ts'

const doc = JSON.parse(
  readFileSync(new URL('../../fixtures/design.dtcg.json', import.meta.url), 'utf8'),
)

test('palettes, roles and sizes come out as a theme', () => {
  const { theme, issues } = readDtcg(doc)
  assert.deepEqual(issues, [])
  assert.equal(theme.primary, 'brand') // the palette keeps its name
  const brand = theme.palettes?.brand as Record<string, string>
  assert.equal(brand['600'], '#155dfc') // from the DTCG colour object
  assert.equal(brand['50'], '#eff6ff') // from a hex string
  assert.equal(theme.danger, 'rose') // not in the file: a Tailwind palette name
  assert.deepEqual(theme.colors, { success: 'emerald' })
  assert.deepEqual(theme.radius, { md: 8, lg: 12 }) // 0.75rem = 12px
  assert.deepEqual(theme.z, { modal: 1400 })
  assert.equal(theme.font, 'Inter, "Helvetica Neue", sans-serif')
  assert.deepEqual(theme.override, { dark: { mutedForeground: 'gray.300' } })
})

test('a step group a role points at is a palette, not a colour role', () => {
  const { theme } = readDtcg(doc)
  assert.equal((theme.colors ?? {}).brand, undefined)
})

const steps = (hex: string) =>
  Object.fromEntries(
    ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'].map(step => [
      step,
      { $value: hex },
    ]),
  )

test('a step group no role points at is a colour of its own name', () => {
  const { theme, issues } = readDtcg({
    color: { success: steps('#10b981'), primary: steps('#155dfc') },
  })
  assert.deepEqual(issues, [])
  assert.deepEqual(theme.colors, { success: 'success' })
  assert.equal(theme.primary, 'primary')
  assert.equal((theme.palettes?.success as Record<string, string>)['500'], '#10b981')
})

test('radius as one dimension means the same as a number in the config', () => {
  assert.equal(readDtcg({ radius: { $value: '12px' } }).theme.radius, 12)
  assert.equal(readDtcg({ radius: { $value: '0.75rem' } }).theme.radius, 12)
})

test('an unknown group or key is a warning with the closest name', () => {
  const { issues } = readDtcg({
    colour: {},
    $description: 'kept',
    font: { sans: { $value: 'Inter' }, mono: { $value: 'x' } },
    override: { drak: {} },
  })
  assert.deepEqual(
    issues.map(issue => `${issue.level} ${issue.path}: ${issue.message}`),
    [
      "warning colour: unknown key, ignored (did you mean 'color'?)",
      'warning font.mono: unknown key, ignored',
      "warning override.drak: unknown key, ignored (did you mean 'dark'?)",
    ],
  )
})

test('dtcgPath names a theme path as it is written in the token file', () => {
  assert.equal(dtcgPath('theme.palettes.brand.50'), 'color.brand.50')
  assert.equal(dtcgPath('theme.primary'), 'color.primary')
  assert.equal(dtcgPath('theme.colors.success'), 'color.success')
  assert.equal(dtcgPath('theme.override.dark.border'), 'override.dark.border')
  assert.equal(dtcgPath('theme.z.modal'), 'z.modal')
})

test('an unsupported dimension unit is an error at its path', () => {
  const { issues } = readDtcg({
    radius: { md: { $type: 'dimension', $value: { value: 1, unit: 'em' } } },
  })
  assert.equal(issues[0]?.path, 'radius.md')
})

test('a JSON Pointer $ref is refused', () => {
  const { issues } = readDtcg({ color: { primary: { $ref: '#/color/brand' } } })
  assert.match(issues[0]?.message ?? '', /\{alias\}/)
})

test('a non-sRGB colour is refused', () => {
  const { issues } = readDtcg({
    color: {
      $type: 'color',
      primary: { 500: { $value: { colorSpace: 'display-p3', components: [0, 0, 1] } } },
    },
  })
  assert.match(issues[0]?.message ?? '', /sRGB only/)
})

const scaleWith = (value: unknown) => ({ color: { primary: { 600: { $value: value } } } })

test('colour objects: sRGB components become hex; another colour space, alpha or a bad value is an error', () => {
  const ok = readDtcg(scaleWith({ colorSpace: 'srgb', components: [1, 0, 0.5] }))
  assert.equal((ok.theme.palettes?.primary as Record<string, string>)['600'], '#ff0080')
  assert.match(
    readDtcg(scaleWith({ colorSpace: 'display-p3', components: [1, 0, 0] })).issues[0].message,
    /sRGB only/,
  )
  assert.match(
    readDtcg(scaleWith({ colorSpace: 'srgb', components: [1, 0, 0], alpha: 0.5 })).issues[0]
      .message,
    /alpha/,
  )
  assert.match(readDtcg(scaleWith(42)).issues[0].message, /expected a #rrggbb string/)
})

test('focus and spacing take px or rem; anything else is an error', () => {
  const { theme, issues } = readDtcg({
    focus: { width: { $value: '3px' }, offset: { $value: '0.125rem' } },
    spacing: { $value: { value: 4, unit: 'px' } },
  })
  assert.deepEqual(issues, [])
  assert.deepEqual(theme.focus, { width: 3, offset: 2 })
  assert.equal(theme.spacing, 4)
  const bad = readDtcg({ focus: { width: { $value: '3em' } }, spacing: { $value: 'wide' } })
  assert.deepEqual(
    bad.issues.map(i => i.path),
    ['focus.width', 'spacing'],
  )
  assert.equal(bad.theme.spacing, undefined)
})

test('an override can set one step of a colour set, by alias or by value', () => {
  const { theme } = readDtcg({
    override: {
      light: {
        primary: {
          DEFAULT: { $value: '{color.indigo.700}' },
          hover: { $value: '#111111' },
          active: { $value: 42 },
        },
      },
    },
  })
  assert.deepEqual(theme.override, {
    light: { primary: { DEFAULT: 'indigo.700', hover: '#111111' } },
  })
})

test('readDtcg lists every issue in file order, and gives the same result twice', () => {
  const file = {
    color: { primary: { $value: 5 }, $ref: 'x' },
    radius: { xl: { $value: '1px' }, sm: { $value: '1em' } },
    z: { modal: { $value: 'a' } },
    focus: { width: { $value: '2pt' } },
    spacing: { $value: 'x' },
    override: { dark: { border: { $value: { colorSpace: 'p3' } } } },
  }
  const first = readDtcg(file)
  assert.deepEqual(
    first.issues.map(issue => issue.path),
    [
      'color',
      'color.primary',
      'radius.xl',
      'radius.sm',
      'z.modal',
      'focus.width',
      'spacing',
      'override.dark.border',
    ],
  )
  assert.deepEqual(readDtcg(file), first)
  assert.deepEqual(readDtcg(doc), readDtcg(doc))
})

test('a colour object without hex or three components, a bare number as a dimension, or a file that is not an object is an error', () => {
  const issues = readDtcg({
    color: { primary: { $value: { colorSpace: 'srgb', components: [1, 0] } } },
    spacing: { $value: 4 },
  }).issues
  assert.deepEqual(
    issues.map(issue => [issue.path, issue.message]),
    [
      ['color.primary', 'expected {color.<palette>} or a Tailwind palette name'],
      ['spacing', 'expected a dimension in px or rem'],
    ],
  )
  const steps = readDtcg({
    color: { primary: { 500: { $value: { colorSpace: 'srgb', components: [1, 0] } } } },
  }).issues
  assert.deepEqual(
    steps.map(issue => issue.path),
    ['color.primary.500'],
  )
  assert.deepEqual(readDtcg([1, 2]).issues, [
    { level: 'error', path: '', message: 'the DTCG file must be a JSON object' },
  ])
})

test('an override set name that is not a token is skipped', () => {
  const read = readDtcg({ override: { light: { primary: { subtle: 'plain' } } } })
  assert.deepEqual(read.theme.override, { light: { primary: {} } })
  assert.deepEqual(read.issues, [])
})

test('the JSON schema allows the groups the parser reads, and no step alias', () => {
  const schema = JSON.parse(
    readFileSync(new URL('../../../schema/dtcg.schema.json', import.meta.url), 'utf8'),
  )
  assert.deepEqual(Object.keys(schema.properties).sort(), [...DTCG_GROUPS].sort())
  assert.equal(schema.additionalProperties, false)
  assert.ok(!JSON.stringify(schema.$defs.stepToken).includes('#/$defs/alias'))
  // what the parser refuses for a step, the schema refuses too
  assert.match(
    readDtcg({ color: { primary: { 600: { $value: '{color.brand.700}' } } } }).theme.palettes
      ?.primary?.['600'] ?? '',
    /^\{/,
  )
})

test("a role's own palette stays its own when another colour points at it", () => {
  const steps = Object.fromEntries(STEPS.map(step => [step, { $value: '#7c3aed' }]))
  const { theme, issues } = readDtcg({
    color: { primary: steps, danger: steps, info: { $value: '{color.primary}' } },
  })
  assert.deepEqual(issues, [])
  assert.equal(theme.primary, 'primary')
  assert.equal(theme.danger, 'danger')
  assert.deepEqual(theme.colors, { info: 'primary' })
})

test('motion: a duration token in ms or s, and a cubicBezier token', () => {
  assert.deepEqual(readDtcg(doc).theme.motion, {
    duration: 300,
    easing: 'cubic-bezier(0.2, 0, 0, 1)',
  })
  const { theme, issues } = readDtcg({
    motion: { duration: { $value: '150ms' }, easing: { $value: [0.4, 0, 0.2, 1] } },
  })
  assert.deepEqual(issues, [])
  assert.deepEqual(theme.motion, { duration: 150, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' })
  // only the tokens given
  assert.deepEqual(readDtcg({ motion: { duration: { $value: '1s' } } }).theme.motion, {
    duration: 1000,
  })
})

test('motion: a bad duration or curve is an error at its path; an unknown token a warning', () => {
  const { theme, issues } = readDtcg({
    motion: {
      duration: { $value: { value: 2, unit: 'min' } },
      easing: { $value: 'ease-in' },
      speed: { $value: 1 },
    },
  })
  assert.deepEqual(theme.motion, {})
  assert.deepEqual(
    issues.map(issue => `${issue.level} ${issue.path}: ${issue.message}`),
    [
      'warning motion.speed: unknown key, ignored',
      'error motion.duration: expected a duration in ms or s',
      'error motion.easing: expected a cubicBezier: four numbers',
    ],
  )
})
