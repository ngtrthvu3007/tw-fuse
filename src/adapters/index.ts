// The only list of libraries: adding one is a folder under adapters/ and a line here.
import { antdAdapter } from './antd/index.ts'
import { chakraAdapter } from './chakra/index.ts'
import type { Adapter } from './contract.ts'
import { mantineAdapter } from './mantine/index.ts'
import { muiAdapter } from './mui/index.ts'

export type { Adapter, Coverage } from './contract.ts'

export const adapters = {
  antd: antdAdapter,
  mui: muiAdapter,
  mantine: mantineAdapter,
  chakra: chakraAdapter,
} satisfies Record<string, Adapter>

export type LibraryName = keyof typeof adapters
export const LIBRARIES = Object.keys(adapters) as LibraryName[]
