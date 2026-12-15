// Put suppressHydrationWarning on <html>: this script changes its attributes before React hydrates
import { MODE_ATTRIBUTES } from './mode-attributes.gen.ts'
import type { ModeChoice } from './mode-store.ts'
import { modeScriptSource } from './mode-script-source.ts'

export function ModeScript({ defaultMode, nonce }: { defaultMode?: ModeChoice; nonce?: string }) {
  const source = modeScriptSource(MODE_ATTRIBUTES, defaultMode)
  return <script nonce={nonce} dangerouslySetInnerHTML={{ __html: source }} />
}
