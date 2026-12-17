import { useState } from 'react'
import { useTheme, useToken } from 'tw-fuse/react'
import type { Kit } from './kits/types'

// Every kit that exists; the run picks one with LIB
const kits = Object.fromEntries(
  Object.entries(import.meta.glob<{ kit: Kit }>('./kits/*.tsx', { eager: true })).map(([path, mod]) => [path.slice(7, -4), mod.kit]),
)
const kit = kits[import.meta.env.VITE_LIB]

export function App() {
  const { resolvedMode, setMode } = useTheme()
  const t = useToken()
  const [modal, setModal] = useState(false)
  return (
    <main className="p-6 flex flex-col items-start gap-4">
      <button id="toggle" onClick={() => setMode(resolvedMode === 'dark' ? 'light' : 'dark')}>toggle mode</button>
      <output id="tok">{t.color.primary.DEFAULT}</output>
      <output id="tok-success">{t.color.success.DEFAULT}</output>
      <output id="cssvar">{t.cssVar.color.primary.DEFAULT}</output>
      <div id="success" className="bg-success size-4" />
      <kit.Button id="btn-primary">Save</kit.Button>
      <kit.Button id="btn-secondary" variant="secondary">Cancel</kit.Button>
      <kit.Button id="btn-danger" variant="danger">Delete</kit.Button>
      <kit.Button id="btn-util" className="bg-danger rounded-none">Utility</kit.Button>
      <kit.Input id="input" />
      <kit.Input id="input-invalid" invalid />
      <kit.Input id="input-disabled" disabled />
      <kit.Checkbox id="checkbox" />
      <kit.Table id="table" />
      <kit.TextButton id="btn-text">Details</kit.TextButton>
      <kit.Card id="card">In a card</kit.Card>
      <button id="open-modal" onClick={() => setModal(true)}>open modal</button>
      <kit.Modal id="modal" open={modal} onClose={() => setModal(false)}>
        <kit.Select id="modal-select" open={modal} />
      </kit.Modal>
    </main>
  )
}
