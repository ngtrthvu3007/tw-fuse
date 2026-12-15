import type { ReactNode } from 'react'
import { FuseProvider, ModeScript } from '../tw-fuse/provider'
import './app.css'

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><ModeScript /></head>
      <body><FuseProvider>{children}</FuseProvider></body>
    </html>
  )
}
