import type { Issue } from '../types.ts'

export const DEFAULT_LAYERS: readonly string[] = [
  'theme',
  'base',
  'library',
  'components',
  'utilities',
]

const PLACEHOLDER = 'library'

export function resolveLayers(
  layers: string[] | undefined,
  libraryLayer: string,
): { order: string[]; issues: Issue[]; notes: string[] } {
  const issues: Issue[] = []
  const notes: string[] = []
  const error = (message: string) => issues.push({ level: 'error', path: 'layers', message })
  if (
    layers !== undefined &&
    (!Array.isArray(layers) || layers.some(name => typeof name !== 'string'))
  ) {
    error(`expected a list of layer names; got ${JSON.stringify(layers)}`)
    return { order: [...DEFAULT_LAYERS], issues, notes }
  }

  const given = layers ?? [...DEFAULT_LAYERS]

  for (const name of DEFAULT_LAYERS) {
    const count = given.filter(entry => entry === name).length
    if (count !== 1) {
      error(`'${name}' must appear exactly once (found ${count})`)
    }
  }

  const position = (name: string) => given.indexOf(name)
  if (given[0] !== 'theme') {
    error('theme must come first')
  }
  // measured: below base, Tailwind's preflight wipes the library's styles
  if (
    position(PLACEHOLDER) !== -1 &&
    position('base') !== -1 &&
    position(PLACEHOLDER) < position('base')
  ) {
    error('the library layer must come after base (Tailwind preflight would wipe it)')
  }

  if (position(PLACEHOLDER) > position('utilities') && position('utilities') !== -1) {
    notes.push(
      'library is above utilities: library styles beat plain utilities, and only ! utilities win',
    )
  }

  return { order: given.map(name => (name === PLACEHOLDER ? libraryLayer : name)), issues, notes }
}

export const layerStatement = (order: string[]) => `@layer ${order.join(', ')};`
