import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  filledText,
  filledTextVars,
  variantVars,
} from '../../../../src/adapters/mantine/variant-vars.ts'

test('light, subtle and outline variants of every theme colour read the token values', () => {
  const vars = variantVars(['primary', 'danger', 'dark', 'gray'])
  assert.equal(vars['--mantine-color-primary-light-color'], 'var(--fuse-primary)')
  assert.equal(vars['--mantine-color-primary-light'], 'var(--fuse-primary-subtle)')
  assert.equal(vars['--mantine-color-danger-outline'], 'var(--fuse-danger)')
  assert.equal(vars['--mantine-color-danger-outline-hover'], 'var(--fuse-danger-subtle)')
  assert.match(
    vars['--mantine-color-danger-light-hover'],
    /var\(--fuse-danger\).*var\(--fuse-danger-subtle\)/,
  )
  assert.equal(vars['--mantine-color-dark-light-color'], undefined)
  // the default Avatar and gray badges: a fill that shows on the page, with the page's text
  assert.equal(vars['--mantine-color-gray-light'], 'var(--fuse-border)')
  assert.equal(vars['--mantine-color-gray-light-color'], 'var(--fuse-foreground)')
})

test('the filled variant of every theme colour is the token, the same as bg-<colour>', () => {
  const vars = variantVars(['primary', 'danger'])
  assert.equal(vars['--mantine-color-danger-filled'], 'var(--fuse-danger)')
  assert.equal(vars['--mantine-color-danger-filled-hover'], 'var(--fuse-danger-hover)')
  assert.equal(vars['--mantine-color-primary-filled'], 'var(--fuse-primary)')
})

test('text on a filled colour is its foreground; a colour of Mantine or a single step keeps its own', () => {
  const textOn = filledText(['primary', 'danger', 'gray', 'dark'], 'primary')
  assert.equal(textOn('danger'), 'var(--fuse-danger-foreground)')
  assert.equal(textOn(undefined), 'var(--fuse-primary-foreground)')
  assert.equal(textOn('gray'), 'var(--fuse-background)')
  // the step Mantine writes a Menu item with: a name for the token too
  assert.equal(textOn('danger.6'), 'var(--fuse-danger-foreground)')
  for (const color of ['grape', 'danger.3', '#ff0000', 'dark']) {
    assert.equal(textOn(color), undefined, color)
  }
})

test('components that compute their own text on a fill read the foreground, unless told otherwise', () => {
  const { Indicator, Checkbox, SegmentedControl, Switch } = filledTextVars(
    filledText(['primary', 'danger'], 'primary'),
  )
  const varsOf = (component: typeof Checkbox, props: object) => component.vars({}, props)
  assert.deepEqual(varsOf(Indicator, { color: 'danger' }), {
    root: { '--indicator-text-color': 'var(--fuse-danger-foreground)' },
  })
  assert.deepEqual(varsOf(Checkbox, {}), {
    root: { '--checkbox-icon-color': 'var(--fuse-primary-foreground)' },
  })
  // the bridge CSS reads this one; a segment without a colour is a plain surface
  assert.deepEqual(varsOf(Switch, {}), {
    root: { '--fuse-on-color': 'var(--fuse-primary-foreground)' },
  })
  assert.deepEqual(varsOf(SegmentedControl, {}), {})
  assert.notDeepEqual(varsOf(SegmentedControl, { color: 'danger' }), {})
  for (const props of [{ iconColor: 'red' }, { variant: 'light' }, { color: 'grape' }]) {
    assert.deepEqual(varsOf(Checkbox, props), {}, JSON.stringify(props))
  }
})

test('the tick of an outlined checkbox or radio takes the colour of its box', () => {
  const { Checkbox, Radio } = filledTextVars(filledText(['primary'], 'primary'))
  assert.deepEqual(Checkbox.vars({}, { variant: 'outline' }), {
    root: { '--checkbox-icon-color': 'var(--checkbox-color)' },
  })
  assert.deepEqual(Radio.vars({}, { variant: 'outline' }), {
    root: { '--radio-icon-color': 'var(--radio-color)' },
  })
})
