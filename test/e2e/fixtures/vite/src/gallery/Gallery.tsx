import { focusProblem, measure, openingProblems, rememberRest } from './measure'
import type { Gallery as Parts } from './types'

declare global {
  interface Window { __overlays: string[]; __measure: typeof measure; __rest: typeof rememberRest; __focus: typeof focusProblem; __opening: typeof openingProblems }
}

export function Gallery({ parts }: { parts: Parts }) {
  const only = new URLSearchParams(location.search).get('only')
  window.__overlays = Object.keys(parts.overlays)
  window.__measure = measure
  window.__rest = rememberRest
  window.__focus = focusProblem
  window.__opening = openingProblems
  const shown = only ? { [only]: parts.overlays[only] } : parts.inline
  return (
    <main className="p-6 flex flex-col gap-6">
      {Object.entries(shown).map(([name, node]) => (
        <section key={name} data-gallery={name} className="flex flex-wrap items-start gap-3">{node}</section>
      ))}
    </main>
  )
}
