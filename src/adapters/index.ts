// The only list of libraries: adding one is a folder under adapters/ and its two entries here.
import type { SystemConfig as ChakraExtensions } from '@chakra-ui/react'
import type { MantineThemeOverride as MantineExtensions } from '@mantine/core'
import type { ThemeOptions as MuiExtensions } from '@mui/material/styles'
import type { ThemeConfig as AntdExtensions } from 'antd'
import { antdAdapter } from './antd/manifest.ts'
import { chakraAdapter } from './chakra/manifest.ts'
import type { Adapter } from './contract.ts'
import { mantineAdapter } from './mantine/manifest.ts'
import { muiAdapter } from './mui/manifest.ts'

export type { Adapter, Coverage } from './contract.ts'

export const adapters = {
  antd: antdAdapter,
  mui: muiAdapter,
  mantine: mantineAdapter,
  chakra: chakraAdapter,
} satisfies Record<string, Adapter>

export type LibraryName = keyof typeof adapters
export const LIBRARIES = Object.keys(adapters) as LibraryName[]

/** extensions.<library>: the library's own theme options */
export type LibraryExtensions = {
  antd: AntdExtensions
  mui: MuiExtensions
  mantine: MantineExtensions
  chakra: ChakraExtensions
}
