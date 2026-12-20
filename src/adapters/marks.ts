// Finders for Adapter.themeMarks: what a library's theme has and no other library's does
import { isPlain, type Plain } from '../types.ts'

export const topKeys = (extensions: Plain, keys: readonly string[]) =>
  keys.filter(key => key in extensions)

/** components.<Name> whose name or options only this library uses */
export const components = (extensions: Plain, owns: (name: string, options: Plain) => boolean) =>
  Object.entries(isPlain(extensions.components) ? extensions.components : {})
    .filter(([name, options]) => isPlain(options) && owns(name, options))
    .map(([name]) => `components.${name}`)
