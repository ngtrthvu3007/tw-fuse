# tw-fuse

One theme for Tailwind CSS v4 and your component library: antd, MUI, Mantine or Chakra UI.

You name a few colours. tw-fuse picks readable steps for light and dark, then generates the CSS and the provider that
give Tailwind's classes and the library's components the same look:

```tsx
<Button type="primary">Save</Button>            {/* antd, in your colour */}
<div className="rounded-lg bg-primary text-primary-foreground">…</div>  {/* Tailwind, the same colour */}
<Button type="primary" className="rounded-full px-8">Save</Button>      {/* utilities win, without ! */}
```

- **One source for colours, radius, font and dark mode.** Change the config, run `generate`, and both sides follow.
- **Readable by construction.** Text is at least 4.5:1 and control outlines 3:1, in both modes.
- **Dark mode without a flash**, also with server rendering in Next.js.
- **The same hooks and class names for every library**: `useTheme`, `useToken`, `bg-primary`, `text-muted-foreground`.

It is a bridge, not a design system: it has no components of its own, and you keep using the library's docs.

**Status: 0.3, beta.** It runs on antd, MUI, Mantine and Chakra UI, and nearly every component of each is checked in
light and dark. It has not been through a large production app yet, and a minor version can still change how something
looks: read the [changelog](CHANGELOG.md) before you update.

## Contents

[Requirements](#requirements) · [Quick start](#quick-start) · [Next.js](#nextjs-app-router) · [Theme](#theme) ·
[Class names](#class-names) · [Dark mode and hooks](#dark-mode-and-hooks) ·
[Library settings](#library-settings) · [Commands](#commands) · [Switching library](#switching-library) ·
[Limits](#limits) · [Updating from 0.2](#updating-from-02)

## Requirements

|              | Supported                                                                  | Tested with                  |
| ------------ | -------------------------------------------------------------------------- | ---------------------------- |
| Node (CLI)   | ≥ 22.18                                                                    | 26                           |
| React        | 19                                                                         | 19.3                         |
| Tailwind CSS | 4, already set up (a CSS file with `@import "tailwindcss"`)                | 4.3                          |
| Library      | `antd` ^6, `@mui/material` ^9, `@mantine/core` ^9 or `@chakra-ui/react` ^3 | 6.7, 9.6, 9.8, 3.38          |
| Bundler      | any that Tailwind v4 supports; Next.js 16 for server rendering             | Vite 8, Next.js 16.5         |
| Browser      | what your library and Tailwind v4 support                                  | Chromium, Firefox and WebKit |

## Quick start

tw-fuse is not on npm yet: install it from a [GitHub release](https://github.com/ngtrthvu3007/tw-fuse/releases).

```bash
npm i -D https://github.com/ngtrthvu3007/tw-fuse/releases/download/v0.3.0/tw-fuse-0.3.0.tgz
npx tw-fuse init
```

Install it first: without it, `npx tw-fuse` looks for a package of that name on npm, which is not this one.

`init` asks for the library and the primary colour. It writes `tw-fuse.config.ts`, installs the library, generates
three files in `tw-fuse/` and points your CSS entry at them. Then it prints what is left to you:

1. **Wrap the app once.**

   ```tsx
   import { FuseProvider } from '../tw-fuse/provider'

   root.render(
     <FuseProvider>
       <App />
     </FuseProvider>,
   )
   ```

2. **Remove the template CSS it names**, if any. A starter's colours on `:root`, `body` or `h1`, its
   `--color-background`, `--font-sans` or `@media (prefers-color-scheme: dark)` override tw-fuse. `init` deletes nothing
   itself.

Commit the three generated files. Do not edit them: change the config, then run `npx tw-fuse generate`.

## Next.js (App Router)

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

### antd with `cacheComponents`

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

### What the server knows

The server does not know the stored mode, so `useToken()` returns light values until hydration. For markup that differs
by mode use `dark:` classes or `t.cssVar`. A control that shows the chosen mode is corrected at hydration.

## Theme

```ts
// tw-fuse.config.ts
import type { Config } from 'tw-fuse'

export default {
  library: 'antd',
  theme: {
    palettes: { brand: '#7c63ff' }, // one colour becomes 11 steps: bg-brand-50 … bg-brand-950
    primary: 'brand',
    colors: { success: 'green', warning: 'amber', info: 'sky' },
    radius: 8,
    font: 'Inter, sans-serif',
  },
  // ssr: 'next',            server rendering in Next.js
  // defaultMode: 'light',   the mode until the user picks one: 'system' (default), 'light' or 'dark'
  // outDir: 'src/theme',    where the three files go; tw-fuse/ by default
} satisfies Config
```

Every field of `theme` is optional:

| Field                       | Accepts                                                                                  | Default                          |
| --------------------------- | ---------------------------------------------------------------------------------------- | -------------------------------- |
| `primary`, `danger`, `gray` | A Tailwind palette (`'indigo'`), one of your `palettes`, a `'#hex'` colour, or 11 steps  | `'blue'`, `'red'`, `'gray'`      |
| `colors`                    | More colours by role: `{ success: 'emerald' }`, same values as above                     | none                             |
| `palettes`                  | Your palettes by name: `{ brand: '#7c63ff' }` or `{ brand: { 50: '#…', …, 950: '#…' } }` | none                             |
| `radius`                    | Pixels (the neighbours on Tailwind's scale become sm and lg), or `{ sm, md, lg }`        | 4 / 6 / 8                        |
| `font`                      | A font stack                                                                             | Tailwind's `--font-sans`         |
| `z`                         | `{ sticky, modal, popover, toast, tooltip }`, increasing                                 | 1100 / 1400 / 1500 / 1700 / 1800 |
| `focus`, `spacing`          | `{ width, offset }` in pixels; the spacing unit in pixels                                | 2 and 2; 4                       |
| `override`                  | `{ light, dark }`: replace a picked value, `{ dark: { mutedForeground: 'gray.300' } }`   | none                             |

**Set the status colours you use.** A name missing from `colors` keeps the library's own colour, which nobody checked:
antd's default warning text is 1.8:1 on white. `init` writes `success`, `warning` and `info` for you.

The theme can also be a design-token file (DTCG): see [docs/token-file.md](docs/token-file.md).

### Where to change what

| To change                        | Edit                                                              |
| -------------------------------- | ----------------------------------------------------------------- |
| A colour, the radius, the font   | `theme`                                                           |
| One value, in light or dark only | `theme.override`: the library and Tailwind both follow            |
| Something only the library has   | `extensions.<library>`, see [Library settings](#library-settings) |
| Something only Tailwind has      | `@theme inline` in your CSS entry                                 |

Don't set `--fuse-*` variables in your own CSS: Tailwind follows them, the library does not.

### Why the button is not exactly your brand colour

A fill has to carry text, so tw-fuse takes the step closest to 500 that is readable. `#7c63ff` at 500 fills buttons with
step 600 in light mode. `generate` says so, and names the way to force your colour:
`override: { light: { primary: { DEFAULT: 'brand.500' } } }`. It then lists every pair that falls below the minimum.

## Class names

The key in JS is the class suffix in camelCase; `DEFAULT` has no suffix.

| For `primary`, `danger` and your `colors` | Class                                                |
| ----------------------------------------- | ---------------------------------------------------- |
| `DEFAULT`: the fill, and coloured text    | `bg-primary`, `text-primary`                         |
| `foreground`: text on the fill            | `text-primary-foreground`                            |
| `hover`, `active`                         | `hover:bg-primary-hover`, `active:bg-primary-active` |
| `subtle`: a pale tint                     | `bg-primary-subtle`                                  |

| Neutral                     | For                                  |
| --------------------------- | ------------------------------------ |
| `background`, `foreground`  | the page and its text                |
| `surface`                   | cards, menus, dialogs, inputs        |
| `muted`, `muted-foreground` | a quiet fill; secondary text         |
| `border`                    | dividers                             |
| `input`, `ring`             | outlines of controls; the focus ring |
| `disabled-foreground`       | disabled text                        |

Tailwind's own classes (`bg-indigo-300`) keep working. Its `transition-*` utilities take the library's speed, so a
`div` and a button fade together.

## Dark mode and hooks

```tsx
import { setMode, useTheme, useToken } from 'tw-fuse/react'

const { mode, resolvedMode, setMode } = useTheme() // mode: 'light' | 'dark' | 'system'
const t = useToken()
t.color.primary.DEFAULT // the value in the current mode, typed with your colour names
t.cssVar.color.primary.DEFAULT // 'var(--fuse-primary)', for inline styles that follow the mode
```

- The choice is remembered in `localStorage`, and other tabs follow it. `system` follows the OS.
- **Light only:** set `defaultMode: 'light'` and never call `setMode('dark')`. A dark OS then never turns the app dark.
- `<html>` carries `data-mode` and the class `light` or `dark`. A `data-mode` on an inner element changes nothing.
- `useToken()` returns the same object while the mode stays, so it can sit in an effect's dependencies. In a long list,
  prefer classes to calling it in every row.
- Outside React, import `tokens` from the generated `theme.ts`.

## Library settings

Data goes in `extensions`, and your own `tsc` checks it. What needs code (functions, locales, provider props) goes in
`<FuseProvider options={…}>`.

```ts
export default {
  library: 'antd',
  extensions: {
    antd: { token: { controlHeight: 36 }, components: { Button: { fontWeight: 600 } } },
  },
} satisfies Config
```

When `extensions` sets something tw-fuse already sets from the theme, `generate` warns and names the `override` that
changes the library and Tailwind together. Your settings for single components always win. For the theme's values:

| Library              | Your value                                                               |
| -------------------- | ------------------------------------------------------------------------ |
| antd                 | wins in antd; Tailwind's classes keep the theme's                        |
| MUI, Mantine, Chakra | is ignored (MUI takes a `palette` outside `colorSchemes`, in light only) |

### antd

- `Modal.confirm()`, `message.success()` and the other static methods render outside the React tree and miss the theme.
  Use `App.useApp()`.
- A nested `ConfigProvider` wins in its subtree for the tokens it sets and what antd derives from them. With another
  `colorPrimary`, also set `colorTextLightSolid`, the text on the fill. For a dark section in a light app, give it
  `inherit: false`.
- The focus ring of buttons is always the theme's `ring`: change it with `override`, not with `colorPrimaryBorder`.
- `.anticon` sits outside every cascade layer, so `text-danger` on an icon does nothing: put it on a wrapping `<span>`.
- With `ssr: 'next'`, `tw-fuse.css` also carries antd's variables (about 6 KB gzip). They come from the config: run
  `generate` after a change to `extensions`. An `algorithm` passed in `options` does not reach them.

<details>
<summary>tw-fuse names and antd tokens</summary>

| tw-fuse                                | antd                                                                                      |
| -------------------------------------- | ----------------------------------------------------------------------------------------- |
| `background`                           | `colorBgLayout`                                                                           |
| `surface`                              | `colorBgContainer`, `colorBgElevated`                                                     |
| `foreground`                           | `colorText`                                                                               |
| `mutedForeground`                      | `colorTextSecondary`, `colorTextTertiary`, `colorTextDescription`, `colorTextPlaceholder` |
| `input`                                | `colorBorder`                                                                             |
| `border`                               | `colorBorderSecondary`, `colorSplit`                                                      |
| `muted`                                | `colorBgContainerDisabled`                                                                |
| `disabledForeground`                   | `colorTextDisabled`                                                                       |
| `ring`                                 | `colorPrimaryBorder`                                                                      |
| `primary`                              | `colorPrimary*`, `colorLink*`, and `colorInfo*` without an `info` colour                  |
| `danger`, `success`, `warning`, `info` | `colorError*`, `colorSuccess*`, `colorWarning*`, `colorInfo*`                             |

</details>

### MUI, Mantine and Chakra

- Don't nest a second provider of the library inside `FuseProvider`: it replaces tw-fuse's fixes.
- **MUI:** `secondary` keeps MUI's purple: set it in `extensions.mui.colorSchemes`. In dark mode raised surfaces keep the
  surface colour, without MUI's white overlay.
- **Mantine:** your colour names are Mantine colours: `<Button color="danger">`, and `danger.6` means the same. `hidden-from` and `visible-from` sit
  outside every layer.
- **Chakra:** your colour names are palettes: `colorPalette="danger"`. Alert, Toast and invalid states ask for Chakra's
  own palettes, so tw-fuse fills `red` with `danger`, and `green`, `orange` and `blue` with `success`, `warning` and
  `info` when the theme has them.

### Layer order

By default plain utilities beat library styles. `layers` changes that; `'library'` stands for the library's own layer.
With `layers: ['theme', 'base', 'components', 'utilities', 'library']` the library beats utilities, and only `!` wins.
This affects the whole app, without any message: `w-full` on an antd InputNumber stops working. A library before `base`
is refused, because Tailwind's preflight would wipe it.

## Commands

| Command                        | What it does                                                                         |
| ------------------------------ | ------------------------------------------------------------------------------------ |
| `npx tw-fuse init`             | Sets up a project. `--library`, `--primary` and `--css <file>` answer its questions  |
| `npx tw-fuse generate`         | Writes the three files, and swaps the packages after a change of library             |
| `npx tw-fuse generate --watch` | Regenerates on every save                                                            |
| `npx tw-fuse generate --check` | Writes nothing; exits 1 when the files do not match the config. For CI or `prebuild` |

Both ask before they install anything: `--yes` agrees, `--no-install` only prints the commands.

`generate` warns about unknown keys (`primry` → `primary`), colours below the minimum, settings that have no effect, and
hand edits it replaces. Types are for `tsc`, so run both: `npx tw-fuse generate && npx tsc --noEmit`.

## Switching library

1. Change `library` in the config.
2. Run `npx tw-fuse generate`. After one question it removes the old packages, installs the new ones and writes the files.
3. Rewrite the components: `tsc` points at every import of the old library.

The theme, the classes and the hooks carry over. Your components do not: `<Button type="primary">` is antd's API. If you
expect to switch, keep the library behind your own small set of components.

## Limits

**Each library keeps its own** font size and breakpoints (antd 14px text and `lg` at 992px, Tailwind 16px and 1024px),
control heights, look of secondary buttons, and the element `className` lands on (a wrapper for MUI and Mantine inputs).

**Known to be hard to read:**

- text in Mantine's `Progress.Label` on a fill, in dark mode: Mantine picks it in JS, from light mode;
- the next button of antd's Tour with `type="primary"`, in dark mode;
- text in antd's `Layout.Header` and `Layout.Sider`, in light mode, as in plain antd: set its colour yourself.

**No message when:**

- a class names a colour that left the theme (`bg-success` after removing `success`): Tailwind drops it;
- a checkbox ignores a large `radius`: its corner stays at 4px or less, or it would look like a radio.

**Not tested yet:** Windows, a strict Content-Security-Policy, and apps that also use `next-themes` (both set the class
on `<html>`, so use one).

## Updating from 0.2

Install the new version, then run `npx tw-fuse generate`: the generated files carry the version, so `--check` fails
until you do. Look at these after it:

- **Chakra:** `colorPalette="red"` is the theme's `danger` now, and `green`, `orange` and `blue` are `success`, `warning`
  and `info` when the theme has them. Styles under `_light` apply now; they did nothing before.
- **antd:** without an `info` colour, Progress, the processing Tag and Badge take the primary colour instead of antd's
  blue.
- **MUI:** dialogs and menus are darker in dark mode.
- **Everywhere:** a Switch that is off has a darker track, and checkboxes keep a small corner.

The full list is in the [changelog](CHANGELOG.md).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
