import { join } from 'node:path'
import { checkKeys } from '../core/index.ts'
import type { Context } from './context.ts'
import type { Config } from '../config.ts'
import type { Issue } from '../types.ts'

export const CONFIG_FILE = 'tw-fuse.config.ts'
const CONFIG_KEYS = [
  'library',
  'theme',
  'extensions',
  'layers',
  'outDir',
  'ssr',
  'defaultMode',
  'breakpoints',
]
const CHOICES: Record<string, string[]> = {
  defaultMode: ['system', 'light', 'dark'],
  breakpoints: ['tailwind', 'library'],
}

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

  const choices: Record<string, string[]> = { library: libraries, ...CHOICES }
  const given = config as Record<string, unknown>
  const wrong = Object.keys(choices).find(
    key =>
      (key === 'library' || given[key] !== undefined) &&
      !choices[key].includes(given[key] as string),
  )

  return wrong
    ? failure(
        wrong,
        `expected one of ${choices[wrong].join(', ')}; got ${JSON.stringify(given[wrong])}`,
      )
    : null
}

function configWarnings(config: object): Issue[] {
  const issues: Issue[] = []
  checkKeys(config, CONFIG_KEYS, '', (path, message) =>
    issues.push({ level: 'warning', path, message }),
  )

  return issues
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

  return (
    checkShape(loaded, Object.keys(ctx.adapters)) ?? {
      config: loaded as Config,
      issues: configWarnings(loaded as Config),
    }
  )
}
