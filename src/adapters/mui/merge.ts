// MUI's deepmerge is not public; a function styleOverrides slot is composed with an object
import { isPlain, type Plain } from '../../types.ts'

export type { Plain }

function mergeValue(earlier: unknown, later: unknown): unknown {
  if (typeof later === 'function' && isPlain(earlier)) {
    return (...args: unknown[]) => mergeValue(earlier, later(...args) ?? {})
  }

  if (!isPlain(later)) {
    return later
  }

  if (isPlain(earlier)) {
    return merge(earlier, later)
  }

  if (typeof earlier === 'function') {
    return (...args: unknown[]) => merge(earlier(...args) ?? {}, later)
  }

  return later
}

export function merge(...sources: Plain[]): Plain {
  const merged: Plain = {}
  for (const source of sources) {
    for (const [key, value] of Object.entries(source)) {
      merged[key] = mergeValue(merged[key], value)
    }
  }

  return merged
}
