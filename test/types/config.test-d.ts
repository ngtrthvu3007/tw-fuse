// Type-level checks of the public config, run by `tsc --noEmit` (no runtime).
import { defineConfig } from '../../src/index.ts'
import type { LibraryName, NotOtherThemes } from '../../src/adapters/index.ts'

defineConfig({ library: 'antd', theme: { primary: 'indigo' } })

// @ts-expect-error: only the four supported libraries
defineConfig({ library: 'bootstrap' })

// @ts-expect-error: radius is px as a number, or { sm, md, lg }
defineConfig({ library: 'antd', theme: { radius: '8px' } })

// motion: ms as a number and a CSS timing function; breakpoints: one of two words
defineConfig({ library: 'mui', theme: { motion: { duration: 200 } }, breakpoints: 'library' })
// @ts-expect-error: the duration is ms as a number
defineConfig({ library: 'mui', theme: { motion: { duration: '200ms' } } })
// @ts-expect-error: 'library' or 'tailwind', not a boolean
defineConfig({ library: 'mui', breakpoints: true })

// extensions take the options of the library in use, and only its key
defineConfig({ library: 'antd', extensions: { antd: { token: { colorText: '#111' } } } })
defineConfig({ library: 'mui', extensions: { mui: { shape: { borderRadius: 4 } } } })
defineConfig({ library: 'mantine', extensions: { mantine: { fontFamily: 'Inter' } } })
defineConfig({ library: 'chakra', extensions: { chakra: { cssVarsPrefix: 'app' } } })

// @ts-expect-error: antd's key after a switch to mui
defineConfig({ library: 'mui', extensions: { antd: {} } })
// @ts-expect-error: mui's key after a switch to antd
defineConfig({ library: 'antd', extensions: { mui: {} } })
// @ts-expect-error: chakra's key after a switch to mantine
defineConfig({ library: 'mantine', extensions: { chakra: {} } })
// @ts-expect-error: mantine's key after a switch to chakra
defineConfig({ library: 'chakra', extensions: { mantine: {} } })

// antd's token names under mui are not MUI's
defineConfig({
  library: 'mui',
  // @ts-expect-error: primaryShadow is an antd Button token
  extensions: { mui: { components: { MuiButton: { primaryShadow: 'none' } } } },
})

// What only another library's theme has is refused under this library's key
defineConfig({ library: 'mantine', extensions: { mantine: { primaryColor: 'green' } } })
defineConfig({
  library: 'mantine',
  // @ts-expect-error: token is antd's
  extensions: { mantine: { token: { colorText: '#111' } } },
})
defineConfig({
  library: 'mantine',
  // @ts-expect-error: MuiButton is MUI's name for Button
  extensions: { mantine: { components: { MuiButton: { defaultProps: {} } } } },
})
defineConfig({
  library: 'antd',
  // @ts-expect-error: globalCss is Chakra's
  extensions: { antd: { globalCss: {} } },
})

// A library whose own types are missing (right after a switch) still refuses another library's theme,
// and still takes its own component names
type Untyped<Library extends LibraryName> = Record<string, unknown> & NotOtherThemes<Library>
const ownNames: Untyped<'mantine'> = { components: { Button: { styles: {} } } }
// @ts-expect-error: MuiButton is MUI's name for Button
const muiNames: Untyped<'mantine'> = { components: { MuiButton: {} } }
// @ts-expect-error: token is antd's
const antdTokens: Untyped<'chakra'> = { token: {} }
export { ownNames, muiNames, antdTokens }
