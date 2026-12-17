import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { adapters } from '../../../src/adapters/index.ts'
import { parseTailwindTheme, readTokens } from '../../../src/core/index.ts'

const tailwind = parseTailwindTheme(
  readFileSync(new URL('../../fixtures/tailwind-theme.css', import.meta.url), 'utf8'),
)
const { tokens } = readTokens({ theme: {}, tailwind })
const warningsFor = (library: keyof typeof adapters, extensions: Record<string, unknown>) =>
  (adapters[library].check?.(tokens!, extensions) ?? []).map(issue => {
    assert.equal(issue.level, 'warning')
    return `${issue.path}: ${issue.message}`
  })

test('MUI: a palette colour, the radius or a z-index tw-fuse sets is a warning; the rest is not', () => {
  const warnings = warningsFor('mui', {
    colorSchemes: {
      dark: { palette: { primary: { main: '#ff0000' }, secondary: { main: '#0f0' } } },
    },
    palette: { error: { main: '#ff0000' } },
    shape: { borderRadius: 2 },
    typography: { fontFamily: 'Arial', h1: { fontSize: 40 } },
    components: { MuiButton: { defaultProps: { disableElevation: true } } },
  })
  assert.equal(warnings.length, 4, warnings.join('\n'))
  assert.match(
    warnings[0],
    /^extensions\.mui\.colorSchemes\.dark\.palette\.primary\.main: .*ignored.*theme\.override\.<mode>\.primary\.DEFAULT/,
  )
  assert.match(warnings[1], /^extensions\.mui\.shape\.borderRadius: .*set it in theme/)
  assert.match(warnings[2], /^extensions\.mui\.typography\.fontFamily: /)
  // MUI gives a palette outside colorSchemes to its light scheme only
  assert.match(
    warnings[3],
    /^extensions\.mui\.palette\.error\.main: .*light mode only.*danger\.DEFAULT/,
  )
})

test('Mantine: a colour tuple, the primary colour or the font is a warning', () => {
  const warnings = warningsFor('mantine', {
    primaryColor: 'grape',
    colors: { danger: ['#f00'], brand2: ['#0f0'] },
    fontFamily: 'Arial',
    headings: { fontFamily: 'Arial' },
  })
  assert.deepEqual(
    warnings.map(line => line.split(':')[0]),
    [
      'extensions.mantine.primaryColor',
      'extensions.mantine.colors.danger',
      'extensions.mantine.fontFamily',
    ],
  )
})

test('Chakra: a token tw-fuse fills is a warning that names the override', () => {
  const warnings = warningsFor('chakra', {
    theme: {
      semanticTokens: {
        colors: {
          bg: { panel: { value: { _light: 'red', _dark: 'blue' } } },
          brand2: { solid: { value: 'red' } },
        },
      },
      tokens: { fonts: { mono: { value: 'Menlo' } } },
    },
  })
  assert.equal(warnings.length, 1, warnings.join('\n'))
  assert.match(
    warnings[0],
    /^extensions\.chakra\.theme\.semanticTokens\.colors\.bg\.panel: .*override\.<mode>\.surface/,
  )
})

test('no extensions, no warnings', () => {
  for (const adapter of Object.values(adapters)) {
    assert.deepEqual(adapter.check?.(tokens!, undefined) ?? [], [], adapter.name)
  }
})
