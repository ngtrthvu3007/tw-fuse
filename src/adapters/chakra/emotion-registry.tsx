'use client'
// Emotion's client cache moves its server <style> tags out of <body> before hydration (React #418)
import createCache from '@emotion/cache'
import { CacheProvider } from '@emotion/react'
import { useServerInsertedHTML } from 'next/navigation'
import { useState, type ReactNode } from 'react'
import { closeLayerStatements } from './layer-statements.ts'

export function EmotionRegistry({ children }: { children: ReactNode }) {
  const [{ cache, flush }] = useState(() => {
    const cache = createCache({ key: 'css' })
    cache.compat = true

    const insert = cache.insert
    let pending: string[] = []

    cache.insert = (...args: Parameters<typeof insert>) => {
      const serialized = args[1]
      if (cache.inserted[serialized.name] === undefined) {
        pending.push(serialized.name)
      }

      return insert(...args)
    }

    const flush = () => {
      const names = pending
      pending = []

      return names
    }

    return { cache, flush }
  })

  useServerInsertedHTML(() => {
    const names = flush()
    if (names.length === 0) {
      return null
    }

    const css = names
      .map(name => cache.inserted[name])
      .filter((rule): rule is string => typeof rule === 'string')
      .join('')
    return (
      <style
        data-emotion={`${cache.key} ${names.join(' ')}`}
        dangerouslySetInnerHTML={{ __html: closeLayerStatements(css) }}
      />
    )
  })

  return <CacheProvider value={cache}>{children}</CacheProvider>
}
