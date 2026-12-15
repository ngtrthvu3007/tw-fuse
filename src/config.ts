// Kept out of types.ts: run-time code imports types.ts and must not pull in the registry
import type { LibraryName } from './adapters/index.ts'
import type { ThemeInput } from './types.ts'

export type { LibraryName } from './adapters/index.ts'

export interface Config {
  library: LibraryName
  /** the theme, or the path of a DTCG token file holding it (from the project folder) */
  theme?: ThemeInput | string
  /** library-only theme data, written into theme.ts and checked by the project's tsc */
  extensions?: Partial<Record<LibraryName, Record<string, unknown>>>
  layers?: string[]
  outDir?: string
  ssr?: false | 'next'
}
