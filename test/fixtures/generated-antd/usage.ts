// The generated theme must fit antd's own types
import type { ThemeConfig } from 'antd'
import { extensions, theme, tokens } from './theme.ts'

export const light: ThemeConfig = { ...extensions, token: theme.light }
export const dark: ThemeConfig = { ...extensions, token: theme.dark }
// light and dark share one type, so a dark value fits where the registered (light) type is expected
export const sameShape: typeof tokens.light = tokens.dark
