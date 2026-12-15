'use client'
import { EmotionRegistry } from './emotion-registry.tsx'
import { FuseProvider as ChakraFuseProvider, type FuseProviderProps } from './provider.tsx'

export type { ChakraTheme, FuseOptions } from './provider.tsx'

export function FuseProvider(props: FuseProviderProps) {
  return (
    <EmotionRegistry>
      <ChakraFuseProvider {...props} />
    </EmotionRegistry>
  )
}
