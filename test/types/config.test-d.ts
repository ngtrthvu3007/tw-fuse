// Type-level checks of the public config, run by `tsc --noEmit` (no runtime).
import { defineConfig } from '../../src/index.ts'

defineConfig({ library: 'antd', theme: { primary: 'indigo' } })

// @ts-expect-error: only the four supported libraries
defineConfig({ library: 'bootstrap' })

// @ts-expect-error: radius is px as a number, or { sm, md, lg }
defineConfig({ library: 'antd', theme: { radius: '8px' } })
