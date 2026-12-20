---
description: "Use tw-fuse in a Next.js App Router project: server rendering for antd, MUI, Mantine or Chakra UI alongside Tailwind CSS v4."
---

# Next.js (App Router)

`init` sets `ssr: 'next'` and installs any extra package your library needs:

- antd: `@ant-design/nextjs-registry`
- MUI: `@mui/material-nextjs` and `@emotion/cache`
- Chakra UI: `@emotion/cache`
- Mantine: nothing

## The layout

Your root layout needs three things: `suppressHydrationWarning` on `<html>`, `<ModeScript />` in `<head>`, and
`<FuseProvider>` around `{children}`:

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

`init` makes these edits in `app/layout.tsx` (or `.jsx`, or under `src/`) when you say yes, or with `--yes`. It adds a
`<head>` if there is none and leaves your classes and fonts alone. If your `<body>` has more than `{children}`, or
already has `FuseProvider`, `init` leaves the file alone and prints what to add.

`ModeScript` sets the mode before the first paint. It changes `<html>` before React hydrates, so you need
`suppressHydrationWarning`. With a strict Content-Security-Policy, pass the nonce: `<ModeScript nonce={nonce} />`.

## create-next-app's CSS

create-next-app's `app/globals.css` sets its own page colours and font. These beat tw-fuse, so the page follows the
OS instead of your mode switch.

`init` offers to remove them, along with the `--color-background` and `--color-foreground` lines in `@theme inline`.

Fonts:

- The template's `--font-sans` (Geist, from `next/font`) moves to `theme.font` in `tw-fuse.config.ts`. Tailwind, the
  page and the library's components then all use it.
- `--font-mono` stays in `@theme inline`. tw-fuse does not set a mono font.

## antd with `cacheComponents`

create-next-app turns `cacheComponents` on. With antd, `next build` then fails: antd reads `Math.random()` or the clock
while rendering, and Next refuses to prerender that.

The fix is to render the provider at request time. `init` writes this into the layout when it edits it:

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

The server still sends complete HTML, just per request instead of prerendered. A stored dark mode stays dark at
hydration, with no white flash.

`<Suspense>` alone also makes the build pass, but then the server sends empty HTML. You can also turn
`cacheComponents` off. MUI, Mantine and Chakra UI don't need any of this.

## What the server knows

The server can't see the stored mode, so `useToken()` returns light values until the page hydrates. For markup that
changes with the mode, use `dark:` classes or `useToken().cssVar`. A mode switch renders as `'system'` on the server
(`resolvedMode` as `'light'`) and shows the stored mode once the page hydrates.
