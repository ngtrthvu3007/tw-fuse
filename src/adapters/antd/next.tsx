'use client'
// the token variables come from tw-fuse.css (generate adds them with ssr: 'next')
import { AntdRegistry } from '@ant-design/nextjs-registry'
import { AntdTheme, type FuseProviderProps } from './provider.tsx'

export type { FuseOptions } from './provider.tsx'

export function FuseProvider(props: FuseProviderProps) {
  return (
    <AntdRegistry layer>
      <AntdTheme {...props} />
    </AntdRegistry>
  )
}
