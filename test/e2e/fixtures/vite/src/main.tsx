import { createRoot } from 'react-dom/client'
import './app.css'
import { App } from './App'
import { Gallery } from './gallery/Gallery'
import type { Gallery as Parts } from './gallery/types'
import { FuseProvider } from './tw-fuse/provider'

const galleries = import.meta.glob<{ gallery: Parts }>('./gallery/*.tsx')
const page = location.pathname === '/gallery'
  ? <Gallery parts={(await galleries[`./gallery/${import.meta.env.VITE_LIB}.tsx`]()).gallery} />
  : <App />

createRoot(document.getElementById('root')!).render(<FuseProvider>{page}</FuseProvider>)
