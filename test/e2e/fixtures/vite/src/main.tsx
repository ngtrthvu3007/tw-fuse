import { createRoot } from 'react-dom/client'
import './app.css'
import { App } from './App'
import { FuseProvider } from './tw-fuse/provider'

createRoot(document.getElementById('root')!).render(<FuseProvider><App /></FuseProvider>)
