import type { Config } from './config.ts'

export { LIBRARIES } from './adapters/index.ts'
export { STEPS } from './types.ts'
export type { Config, LibraryName } from './config.ts'
export type {
  ColorSet,
  Issue,
  Mode,
  Neutral,
  OverrideMap,
  PaletteInput,
  ResolvedTokens,
  Scale,
  Step,
  ThemeInput,
  Tokens,
  ZScale,
} from './types.ts'

export const defineConfig = (config: Config): Config => config
