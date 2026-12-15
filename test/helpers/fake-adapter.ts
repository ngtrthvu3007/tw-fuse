import type { Adapter } from '../../src/adapters/index.ts'
import type { DraftTokens } from '../../src/types.ts'

/** A fifth library that exists only in tests: proves a manifest plugs in without touching core. */
export function fakeAdapter() {
  const validated: DraftTokens[] = []
  const adapter: Adapter<{ primary: string }> = {
    name: 'fifth',
    layer: 'fifth',
    packages: { 'fifth-ui': '^1' },
    translate: t => ({ primary: t.color.light.sets.primary.DEFAULT }),
    coverage: { primary: 'mapped' },
    types: {
      imports: '// fifth-ui types marker',
      theme: '{ primary: string }',
      extensions: 'Record<string, unknown>',
    },
    runtimeEntry: { default: 'fifth-ui/fuse' },
    validate: t => {
      validated.push(t)
      return []
    },
  }
  return { adapter, validated }
}
