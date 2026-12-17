// MUI's deepmerge is not public; a styleOverrides slot that is a function is composed with an object,
// not replaced by it or the other way round
export type Plain = Record<string, unknown>
const isPlain = (value: unknown): value is Plain =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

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
