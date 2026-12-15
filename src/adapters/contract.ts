import type { DraftTokens, Issue, ResolvedTokens } from '../types.ts'

export type Coverage = 'mapped' | 'derived' | 'unsupported'

export interface Adapter<Theme = unknown> {
  name: string
  layer: string
  packages: Record<string, string>
  translate(tokens: ResolvedTokens): Theme
  coverage: Record<string, Coverage>
  /** TypeScript written into the generated theme.ts so the project's own tsc checks it */
  types: { imports: string; theme: string; extensions: string }
  runtimeEntry: { default: string; next?: string }
  nextPackages?: Record<string, string>
  /**
   * written into tw-fuse.css after the layer statement, so the app's import order cannot put the
   * library first
   */
  css?: { import: string; bridge: string }
  /**
   * extra CSS a server-rendered page needs before hydration (antd: its token variables); build time
   * only
   */
  ssrCss?(theme: Theme, projectDir: string): Promise<string>
  // runs on the draft even when the theme has other errors, so all errors come out together
  validate?(draft: DraftTokens): Issue[]
  modeAttributes?: string[]
}
