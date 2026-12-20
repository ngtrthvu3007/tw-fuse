# Next.js (App Router)

`init` sets `ssr: 'next'` and installs the extra package a library needs (antd `@ant-design/nextjs-registry`; MUI
`@mui/material-nextjs` and `@emotion/cache`; Chakra `@emotion/cache`; Mantine none). The layout also gets `ModeScript`,
which sets the mode before the first paint.

`init` edits `app/layout.tsx` (or `.jsx`, or under `src/`) for you when it asks and you agree, or with `--yes`: the
import, `suppressHydrationWarning` on `<html>`, `<ModeScript />` in `<head>` (a `<head>` is added if there is none),
and `<FuseProvider>` around the body's `{children}`. Classes, fonts and the rest stay as they are. It edits only a
layout whose `<body>` holds just `{children}`, and never one that has `FuseProvider` already; otherwise the next step
shows what to add:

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

## create-next-app's CSS

`app/globals.css` from create-next-app sets the page colours in `:root`, again under `prefers-color-scheme: dark`, and in
`body`, with a font. These win over tw-fuse: the page follows the OS instead of the mode switch. `init` offers to remove
them, with the `--color-background` and `--color-foreground` lines of `@theme inline`.

The template's `--font-sans` (Geist, from `next/font`) moves to `theme.font` in `tw-fuse.config.ts`, so Tailwind, the
page and the library's components all use it. `--font-mono` stays in `@theme inline`: tw-fuse does not set a mono font.

## antd with `cacheComponents`

create-next-app turns `cacheComponents` on, and `next build` then fails with antd: its components read `Math.random()`
or the clock while rendering, which Next refuses to prerender. Render the provider at request time (`init` writes this
into the layout when it edits it):

```tsx
// app/layout.tsx
import { Suspense } from 'react'
import { connection } from 'next/server'
import { FuseProvider, ModeScript } from '../tw-fuse/provider'
import './globals.css'

async function AtRequest({ children }: { children: React.ReactNode }) {
  await connection()
  return children
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <ModeScript />
      </head>
      <body>
        <Suspense>
          <AtRequest>
            <FuseProvider>{children}</FuseProvider>
          </AtRequest>
        </Suspense>
      </body>
    </html>
  )
}
```

The server still sends complete HTML, but per request instead of prerendered. (With `<Suspense>` alone the build passes
too, and the server HTML is empty.) Or turn `cacheComponents` off. MUI, Mantine and Chakra need none of this.

Inside this `<Suspense>`, a stored dark mode stays dark at hydration, without a white flash.

## What the server knows

The server does not know the stored mode, so `useToken()` returns light values until hydration. For markup that differs
by mode use `dark:` classes or `t.cssVar`. A control that shows the chosen mode is corrected at hydration.
