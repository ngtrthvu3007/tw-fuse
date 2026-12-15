import { join } from 'node:path'
import type { Context } from './context.ts'
import type { Config } from '../config.ts'
import type { Issue } from '../types.ts'

export const CONFIG_FILE = 'tw-fuse.config.ts'

type Loaded = { config?: Config; issues: Issue[] }

const failure = (path: string, message: string): Loaded => ({
  issues: [{ level: 'error', path, message }],
})

// What the default export must look like; null when it is a usable config
function checkShape(config: unknown, libraries: string[]): Loaded | null {
  if (!config || typeof config !== 'object') {
    return failure(CONFIG_FILE, 'the default export must be the config object')
  }

  if ('tokens' in config) {
    return failure('tokens', "tokens was removed: put the path in theme: './x.json'")
  }

  const { library } = config as Partial<Config>
  if (!libraries.includes(library as string)) {
    const got = JSON.stringify(library)
    return failure('library', `expected one of ${libraries.join(', ')}; got ${got}`)
  }

  return null
}

export async function loadConfig(dir: string, ctx: Context): Promise<Loaded> {
  const file = join(dir, CONFIG_FILE)
  if (!ctx.fs.exists(file)) {
    return failure(CONFIG_FILE, 'not found; run npx tw-fuse init')
  }

  let loaded: unknown
  try {
    loaded = await ctx.importConfig(file)
  } catch (error) {
    return failure(CONFIG_FILE, `cannot load: ${(error as Error).message}`)
  }

  return checkShape(loaded, Object.keys(ctx.adapters)) ?? { config: loaded as Config, issues: [] }
}
