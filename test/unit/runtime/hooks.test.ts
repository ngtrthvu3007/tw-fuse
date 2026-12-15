import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { TokenProvider, useTheme, useToken } from '../../../src/runtime/index.ts'
import type { Tokens } from '../../../src/types.ts'

const tokens = {
  color: {
    background: '#ffffff',
    mutedForeground: '#666666',
    primary: {
      DEFAULT: '#155dfc',
      foreground: '#ffffff',
      hover: '#1447e6',
      active: '#193cb8',
      subtle: '#dbeafe',
    },
  },
} as unknown as Tokens
const both = { light: tokens, dark: tokens }

test('useToken returns the light tokens on the server, with css variables named like the CSS', () => {
  let seen: ReturnType<typeof useToken> | undefined
  const Probe = () => {
    seen = useToken()
    return null
  }
  renderToString(createElement(TokenProvider, { tokens: both, children: createElement(Probe) }))
  assert.equal(seen!.color.background, '#ffffff')
  assert.equal(seen!.cssVar.color.mutedForeground, 'var(--fuse-muted-foreground)')
  assert.deepEqual(seen!.cssVar.color.primary, {
    DEFAULT: 'var(--fuse-primary)',
    foreground: 'var(--fuse-primary-foreground)',
    hover: 'var(--fuse-primary-hover)',
    active: 'var(--fuse-primary-active)',
    subtle: 'var(--fuse-primary-subtle)',
  })
})

test('useToken outside the provider says where it must be used', () => {
  const Probe = () => {
    useToken()
    return null
  }
  assert.throws(() => renderToString(createElement(Probe)), /inside <FuseProvider>/)
})

test('useTheme renders system / light on the server', () => {
  let seen: ReturnType<typeof useTheme> | undefined
  const Probe = () => {
    seen = useTheme()
    return null
  }
  renderToString(createElement(Probe))
  assert.equal(seen!.mode, 'system')
  assert.equal(seen!.resolvedMode, 'light')
  assert.equal(typeof seen!.setMode, 'function')
})

test('useToken returns the same object for the same mode', () => {
  const seen: ReturnType<typeof useToken>[] = []
  const Probe = () => {
    seen.push(useToken())
    return null
  }
  const tree = createElement(TokenProvider, { tokens: both, children: createElement(Probe) })
  renderToString(tree)
  renderToString(tree)
  assert.equal(seen[0], seen[1])
})
