# Next.js (App Router)

`init` sets `ssr: 'next'` and installs the extra package a library needs (antd `@ant-design/nextjs-registry`; MUI
`@mui/material-nextjs` and `@emotion/cache`; Chakra `@emotion/cache`; Mantine none). The layout also gets `ModeScript`,
which sets the mode before the first paint:

```tsx
// app/layout.tsx
import { FuseProvider, ModeScript } from '../tw-fuse/provider'
import './globals.css'

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <ModeScript />
      </head>
      <body>
        <FuseProvider>{children}</FuseProvider>
      </body>
    </html>
  )
}
```

`suppressHydrationWarning` is needed because `ModeScript` changes `<html>` before React hydrates. With a strict
Content-Security-Policy, pass the nonce: `<ModeScript nonce={nonce} />`.

## antd with `cacheComponents`

create-next-app turns `cacheComponents` on, and `next build` then fails with antd: its components read `Math.random()`
or the clock while rendering, which Next refuses to prerender. Render the provider at request time:

```tsx
import { Suspense } from 'react'
import { connection } from 'next/server'
import { FuseProvider } from '../tw-fuse/provider'

async function AtRequest({ children }: { children: React.ReactNode }) {
  await connection()
  return children
}

// in <body>, instead of <FuseProvider> alone
export const Providers = ({ children }: { children: React.ReactNode }) => (
  <Suspense>
    <AtRequest>
      <FuseProvider>{children}</FuseProvider>
    </AtRequest>
  </Suspense>
)
```

The server still sends complete HTML, but per request instead of prerendered. (With `<Suspense>` alone the build passes
too, and the server HTML is empty.) Or turn `cacheComponents` off. MUI, Mantine and Chakra need none of this.

Inside this `<Suspense>`, a stored dark mode stays dark at hydration, without a white flash.

## What the server knows

The server does not know the stored mode, so `useToken()` returns light values until hydration. For markup that differs
by mode use `dark:` classes or `t.cssVar`. A control that shows the chosen mode is corrected at hydration.
