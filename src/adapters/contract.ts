import type { Issue, Motion, Plain, ResolvedTokens } from '../types.ts'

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
  /** written into tw-fuse.css after the layer statement, whatever the app's import order */
  css?: { import?: string; bridge: string }
  /** CSS a server-rendered page needs before hydration (antd's token variables); build time only */
  ssrCss?(theme: Theme, projectDir: string, extensions?: Record<string, unknown>): Promise<string>
  /** warnings on the finished theme and the config's extensions for this library */
  check?(tokens: ResolvedTokens, extensions: Record<string, unknown> | undefined): Issue[]
  modeAttributes?: string[]
  /** its components read Math.random() or the clock in render, which cacheComponents refuses */
  rendersAtRequest?: boolean
  /** the library's own transition: Tailwind's default one follows it while theme.motion is unset */
  motion?: Motion
  /** the library's breakpoints in px, by its own names, for config breakpoints: 'library' */
  breakpoints?: Record<string, number>
  /** paths that only this library's theme has, so its theme under another library's key is caught
   * even before that library is installed; shape: how its own theme is written, for the message */
  themeMarks?: { find(extensions: Plain): string[]; shape: string }
}
