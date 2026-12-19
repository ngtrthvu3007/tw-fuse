import { connection } from 'next/server'
import { type ReactNode, Suspense } from 'react'
import { FuseProvider, ModeScript } from '../tw-fuse/provider'
import './app.css'

// docs/nextjs.md: antd renders at request time; PLAIN_PROVIDER=1 leaves that out (ssr.spec.ts)
const atRequest = process.env.NEXT_PUBLIC_LIB === 'antd' && !process.env.PLAIN_PROVIDER

async function AtRequest({ children }: { children: ReactNode }) {
  await connection()
  return children
}

export default function RootLayout({ children }: { children: ReactNode }) {
  const provider = <FuseProvider>{children}</FuseProvider>
  return (
    <html lang="en" suppressHydrationWarning>
      <head><ModeScript /></head>
      <body>
        {atRequest ? (
          <Suspense>
            <AtRequest>{provider}</AtRequest>
          </Suspense>
        ) : (
          provider
        )}
      </body>
    </html>
  )
}
