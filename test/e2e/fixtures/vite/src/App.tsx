import { useState } from 'react'
import { useTheme, useToken } from 'tw-fuse/react'
import type { Kit } from './kits/types'

// Every kit that exists; the run picks one with LIB
const kits = Object.fromEntries(
  Object.entries(import.meta.glob<{ kit: Kit }>('./kits/*.tsx', { eager: true })).map(([path, mod]) => [path.slice(7, -4), mod.kit]),
)
const kit = kits[import.meta.env.VITE_LIB]

export function App() {
  const { mode, resolvedMode, setMode } = useTheme()
  const t = useToken()
  const [modal, setModal] = useState(false)
  const [shown, setShown] = useState(true)
  return (
    <main className="p-6 flex flex-col items-start gap-4">
      <button id="toggle" onClick={() => setMode(resolvedMode === 'dark' ? 'light' : 'dark')}>toggle mode</button>
      <output id="mode">{mode}</output>
      {kit.LibraryMode && <><kit.LibraryMode id="library-dark" mode="dark" /><kit.LibraryMode id="library-system" mode="system" /></>}
      <output id="tok">{t.color.primary.DEFAULT}</output>
      <output id="tok-success">{t.color.success.DEFAULT}</output>
      <output id="cssvar">{t.cssVar.color.primary.DEFAULT}</output>
      <output id="tok-motion">{JSON.stringify(t.motion)}</output>
      <output id="tok-breakpoints">{JSON.stringify(t.breakpoints)}</output>
      <output id="cssvar-motion">{t.cssVar.motion.duration}</output>
      <div id="success" className="bg-success size-4" />
      <div id="rounded" className="rounded size-4" />
      <div id="rounded-md" className="rounded-md size-4" />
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
      <button id="motion-toggle" onClick={() => setShown(!shown)}>toggle motion</button>
      <div id="tw-motion" className={`transition size-4 bg-primary ${shown ? 'opacity-100' : 'opacity-0'}`} />
      <kit.Motion id="lib-motion" open={shown} />
      <kit.Breakpoints id="lib-breakpoints" />
      {/* every library's names; a name the CSS does not define never shows */}
      <output id="tw-breakpoints">
        <span className="hidden xs:inline">xs </span><span className="hidden sm:inline">sm </span><span className="hidden md:inline">md </span>
        <span className="hidden lg:inline">lg </span><span className="hidden xl:inline">xl </span><span className="hidden 2xl:inline">2xl </span>
        <span className="hidden xxl:inline">xxl </span><span className="hidden xxxl:inline">xxxl </span>
      </output>
      <button id="open-modal" onClick={() => setModal(true)}>open modal</button>
      <kit.Modal id="modal" open={modal} onClose={() => setModal(false)}>
        <kit.Select id="modal-select" open={modal} />
      </kit.Modal>
    </main>
  )
}
