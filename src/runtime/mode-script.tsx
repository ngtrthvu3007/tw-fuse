// Put suppressHydrationWarning on <html>: this script changes its attributes before React hydrates
import { MODE_ATTRIBUTES } from './mode-attributes.gen.ts'
import { modeScriptSource } from './mode-script-source.ts'

const SCRIPT = modeScriptSource(MODE_ATTRIBUTES)

export function ModeScript() {
  return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />
}
