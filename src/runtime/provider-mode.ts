import { useDeferredValue, useEffect, useRef } from 'react'

import type { Mode } from '../types.ts'
import { readMode, useResolvedMode } from './react.ts'

// The mode for a library's provider. It hydrates with the server's light, and corrects that in a deferred
// update: a sync one reaches a <Suspense> that has not hydrated yet, and React then drops its server HTML
// and renders it again. Later changes are not deferred: the library switches with the page
export function useProviderMode(): Mode {
  const mode = useResolvedMode()
  const deferred = useDeferredValue(mode)
  const corrected = useRef(false)
  const shown = corrected.current ? mode : deferred
  useEffect(() => {
    corrected.current ||= shown === readMode()
  }, [shown])
  return shown
}
