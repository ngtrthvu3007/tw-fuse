// Kept out of types.ts: run-time code imports types.ts and must not pull in the registry
import type { LibraryExtensions, LibraryName, NotOtherThemes } from './adapters/index.ts'
import type { ThemeInput } from './types.ts'

export type { LibraryName } from './adapters/index.ts'

// Types not installed resolve to any, which would swallow NotOtherThemes: an open record instead
type Typed<Options> = unknown extends Options ? Record<string, unknown> : Options

interface Common {
  /** the theme, or the path of a DTCG token file holding it (from the project folder) */
  theme?: ThemeInput | string
  layers?: string[]
  outDir?: string
  ssr?: false | 'next'
  /** the mode before the user picks one; 'light' keeps a light-only app light on a dark OS */
  defaultMode?: 'system' | 'light' | 'dark'
  /** 'library': the library's breakpoints replace Tailwind's, so sm: / md: / lg: move */
  breakpoints?: 'tailwind' | 'library'
}

// Another library's key: the editor shows this sentence rather than a type mismatch
type Moved<Library extends LibraryName> = {
  [Other in Exclude<
    LibraryName,
    Library
  >]?: `extensions.${Other} is ${Other}'s theme, but library is '${Library}': move what still applies into extensions.${Library}`
}

// One member per library, so extensions takes only the key of the library in use
export type Config = {
  [Library in LibraryName]: Common & {
    /** after changing it, run npx tw-fuse generate: it swaps the packages and rewrites tw-fuse/ */
    library: Library
    /** library-only theme data, written into theme.ts and checked by the project's tsc */
    extensions?: {
      [Key in Library]?: Typed<LibraryExtensions[Key]> & NotOtherThemes<Library>
    } & Moved<Library>
  }
}[LibraryName]
