// The only list of libraries: adding one is a folder under adapters/ and its three entries here.
import type { SystemConfig as ChakraExtensions } from '@chakra-ui/react'
import type { MantineThemeOverride as MantineExtensions } from '@mantine/core'
import type { ThemeOptions as MuiExtensions } from '@mui/material/styles'
import type { ThemeConfig as AntdExtensions } from 'antd'
import { ANTD_KEYS, antdAdapter } from './antd/manifest.ts'
import { CHAKRA_KEYS, chakraAdapter } from './chakra/manifest.ts'
import type { Adapter } from './contract.ts'
import { MANTINE_KEYS, mantineAdapter } from './mantine/manifest.ts'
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

/** top-level keys only one library's theme has (the types side of Adapter.themeMarks) */
type OwnThemeKeys = {
  antd: (typeof ANTD_KEYS)[number]
  mui: never
  mantine: (typeof MANTINE_KEYS)[number]
  chakra: (typeof CHAKRA_KEYS)[number]
}

/** extensions.<library> refuses what only another library's theme has, even while its own types are missing */
export type NotOtherThemes<Library extends LibraryName> = {
  [Key in OwnThemeKeys[Exclude<
    LibraryName,
    Library
  >]]?: `${Key} belongs to another library's theme, not ${Library}'s`
} & (Library extends 'mui'
  ? unknown
  : {
      components?: Record<string, unknown> & {
        [Name: `Mui${string}`]: `${Library} names its components without Mui: Button, not MuiButton`
      }
    })
