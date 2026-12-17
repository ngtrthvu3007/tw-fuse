# tw-fuse

One config for Tailwind v4 and a component library: antd, MUI, Mantine or Chakra UI.

tw-fuse takes a few colours, picks readable steps from your Tailwind palettes, and generates three files. With them, Tailwind utilities and the library's components share one theme. The cascade-layer order is set, dark mode follows one switch, and popups stack above modals. `useTheme` and `useToken` work the same whatever the library.

It is a bridge, not a design system: no components of its own. You keep using the library's components and docs.

## Requirements

- Node ≥ 22.18 (for the CLI)
- React 19
- Tailwind CSS v4, already set up for your bundler
- One of: `antd` ^6, `@mui/material` ^9, `@mantine/core` ^9, `@chakra-ui/react` ^3

## Setup

Tailwind v4 must already work in the project (a CSS file with `@import "tailwindcss"`).

tw-fuse is not on npm yet: install it from a [GitHub release](https://github.com/ngtrthvu3007/tw-fuse/releases),
then run `init`.

```bash
npm i -D https://github.com/ngtrthvu3007/tw-fuse/releases/download/v0.2.0/tw-fuse-0.2.0.tgz
npx tw-fuse init
```

`init` asks for the library and the primary colour, then:

1. writes `tw-fuse.config.ts`;
2. installs the library and tw-fuse;
3. generates `tw-fuse/tw-fuse.css`, `theme.ts`, `provider.tsx` at the project root;
4. replaces the `@import "tailwindcss";` line of your CSS entry with the import of `tw-fuse.css`, and prints the
   change. With several CSS files that import Tailwind it asks which one (`--css <path>` picks it).

Last step, by hand: wrap your app root once (`init` prints the import path for `src/main.tsx` or `app/layout.tsx`;
in a Next.js app it also prints the `ModeScript` step, see [Server rendering](#server-rendering-nextjs-app-router)).
`init` also names the rules a starter template left in your CSS entry that override tw-fuse (`body` colours,
`--color-background`, `--font-sans`, `@media (prefers-color-scheme: dark)`): remove them. It deletes nothing itself.

```tsx
import { FuseProvider } from '../tw-fuse/provider'

root.render(
  <FuseProvider>
    <App />
  </FuseProvider>,
)
```

The config `init` wrote:

```ts
// tw-fuse.config.ts (a type-only import, so it loads before tw-fuse is installed)
import type { Config } from 'tw-fuse'

export default {
  library: 'antd',
  theme: { primary: 'indigo' },
  // ssr: 'next',            written by init in a Next.js app
  // outDir: 'src/theme',    where the three files go; the default is tw-fuse/ at the root
  // defaultMode: 'light',   the mode until the user picks one: 'system' (default), 'light' or 'dark'
} satisfies Config
```

The three generated files are meant to be committed. Never edit them: change the config and run
`npx tw-fuse generate` again. Each file ends with a hash of its content, so `generate` says when it replaces a
hand edit. `generate --watch` regenerates on every save.

`generate` checks more than `tsc` does: an unknown key in the config, the theme or a token file is a warning
with the closest name (`primry` → `primary`). Run both after a change: `npx tw-fuse generate && npx tsc --noEmit`
(`next build` type-checks, `next dev` does not).

For CI or `prebuild`, `npx tw-fuse generate --check` writes nothing and exits 1 when the files differ from what the
config gives. `generate` also exits 1 while the library's packages are missing.

### Installs

`init`, and `generate` after a library switch, show the exact install command and ask before running it:

- the package manager is read from your lockfile, so `.npmrc` settings apply;
- each package is pinned to the major tw-fuse supports;
- `--yes` skips the question;
- `--no-install` only prints the command.

## Theme

Every field is optional:

| Field                       | Accepts                                                                                       | Default                          |
| --------------------------- | --------------------------------------------------------------------------------------------- | -------------------------------- |
| `primary`, `danger`, `gray` | A palette name (Tailwind's, or one of `palettes`), one `'#hex'` colour, or 11 steps           | `'blue'`, `'red'`, `'gray'`      |
| `colors`                    | More colours by role: `{ success: 'emerald' }`, same values as above                          | —                                |
| `palettes`                  | Your own palettes by name: `{ brand: '#7c63ff' }` or `{ brand: { 50: '#…', …, 950: '#…' } }`  | —                                |
| `radius`                    | px number (its neighbours on Tailwind's scale become sm / lg), or `{ sm, md, lg }`            | 4 / 6 / 8                        |
| `font`                      | A font stack                                                                                  | Tailwind's `--font-sans`         |
| `z`                         | `{ sticky, modal, popover, toast, tooltip }`, increasing                                      | 1100 / 1400 / 1500 / 1700 / 1800 |
| `focus`, `spacing`          | `{ width, offset }` px; spacing unit px                                                       | 2 / 2; 4                         |
| `override`                  | `{ light?, dark? }`: replace a picked value, e.g. `{ dark: { mutedForeground: 'gray.300' } }` | —                                |

Steps are picked to meet WCAG 2.2:

- text, including coloured text, is at least 4.5:1 on the page and on its own tint (`text-danger` on
  `bg-danger-subtle`);
- control outlines and the focus ring are at least 3:1.

`generate` prints what it picked for each mode, then checks the final colours, overrides included, and lists any
pair below the minimum.

One `'#hex'` colour becomes 11 steps with your colour at 500; the curve follows the closest Tailwind palette. A
named palette keeps its name: `palettes: { brand: '#7c63ff' }, primary: 'brand'` gives `bg-primary` and
`bg-brand-50` … `bg-brand-950`.

The fill is the step closest to 500 that passes, so it is not always the colour you call your brand colour
(`#7c63ff` at 500 fills buttons with step 600). `generate` notes it for your own palettes, with the override that
forces 500: `override: { light: { primary: { DEFAULT: 'brand.500' } } }`. The WCAG check then reports what fails.

Library-only theme data goes in `extensions: { antd: { components: { Button: { controlHeight: 36 } } } }`. It is type-checked by your own `tsc`. Settings that need code (antd `locale`, MUI `styleOverrides` functions, `MantineProvider` props) go in `<FuseProvider options={…}>`.

Where to change what:

| To change                                   | Edit                                                         |
| ------------------------------------------- | ------------------------------------------------------------ |
| A colour, the radius, the font              | `theme` in the config, or the token file                     |
| One value, for light or dark only           | `theme.override`: the library and Tailwind follow            |
| A library-only token (antd `controlHeight`) | `extensions.<library>`                                       |
| One component of the library                | `extensions.antd.components`, `extensions.mui.components`, … |
| A Tailwind-only token                       | `@theme inline` in your CSS entry                            |

Don't set `--fuse-*` variables in your own CSS: Tailwind follows them, the library does not.

With antd, a value in `extensions.antd.token` wins over tw-fuse's, but only antd sees it: `generate` warns when it
is a token tw-fuse sets and names the `override` that changes both. A nested `ConfigProvider` with its own `theme`
wins in its subtree for the tokens it sets and what antd derives from them (`colorPrimary` → its hover colours).
antd's alias tokens stay tw-fuse's there: with another `colorPrimary`, also set `colorTextLightSolid` (the text on
the fill). For a dark section inside a light app, give the nested provider `inherit: false`. With MUI,
Mantine and Chakra, don't nest a second provider of the library inside: it replaces tw-fuse's fixes.

Chakra's status components ask for its own palettes: tw-fuse fills `red` with `danger`, and `green`, `orange` and `blue`
with `success`, `warning` and `info` when the theme has them. With any library, a status colour missing from `colors`
stays the library's own, which is not checked for contrast (antd's warning text is 1.8:1): set the ones you use.

antd's static methods (`Modal.confirm()`, `message.success()`) render outside the React tree and miss the theme:
use `App.useApp()` instead.

How tw-fuse's names map to antd's:

| tw-fuse                                | antd                                                                     |
| -------------------------------------- | ------------------------------------------------------------------------ |
| `background`                           | `colorBgLayout`                                                          |
| `surface`                              | `colorBgContainer`, `colorBgElevated`                                    |
| `foreground`                           | `colorText`                                                              |
| `mutedForeground`                      | `colorTextSecondary`, `colorTextDescription`, `colorTextPlaceholder`     |
| `input`                                | `colorBorder`                                                            |
| `border`                               | `colorBorderSecondary`, `colorSplit`                                     |
| `muted`                                | `colorBgContainerDisabled`, Segmented's track                            |
| `disabledForeground`                   | `colorTextDisabled`                                                      |
| `ring`                                 | `colorPrimaryBorder`                                                     |
| `primary`                              | `colorPrimary*`, `colorLink*`                                            |
| `danger`, `success`, `warning`, `info` | `colorError*`, `colorSuccess*`, … (fill, hover, active, `Bg` = `subtle`) |

### Token file

`theme` can also be the path of a DTCG token file instead of the object: `theme: './design.dtcg.json'` (from the
project folder). The file is then the whole theme, never merged with an object; library-only data stays in
`extensions` in the config. Every field is optional:

```json
{
  "$schema": "./node_modules/tw-fuse/schema/dtcg.schema.json",
  "color": {
    "brand": { "50": { "$value": "#f3f4fe" }, "…": {}, "950": { "$value": "#1e1b4b" } },
    "primary": { "$value": "{color.brand}" },
    "success": { "$value": "emerald" }
  },
  "radius": { "sm": { "$value": "6px" }, "md": { "$value": "8px" }, "lg": { "$value": "12px" } },
  "font": { "sans": { "$value": ["Be Vietnam Pro", "sans-serif"] } },
  "spacing": { "$value": "4px" },
  "focus": { "width": { "$value": "2px" }, "offset": { "$value": "2px" } },
  "z": { "modal": { "$value": 1400 }, "popover": { "$value": 1500 } },
  "override": { "dark": { "mutedForeground": { "$value": "{color.gray.300}" } } }
}
```

- A step group (all 11 steps, 50 … 950) is a palette; an alias (`{color.brand}`) or a Tailwind palette name is a
  colour. A step group no alias points at is a colour of its own name: `color.success` as 11 steps gives
  `bg-success`.
- `radius` is three sizes, or one (`{ "$value": "12px" }`), which means the same as `radius: 12` in the config.
- Refused with an error: a colour that points at one step (`{color.brand.600}`), nested groups, a step that
  aliases another step, `oklch` colours.
- Errors and warnings name the path in the file (`design.dtcg.json: color.brand.100`).

## Names

One rule: the key in JS is the class suffix in camelCase, and `DEFAULT` is the class with no suffix.

| Colour keys (`primary`, `danger`, your `colors`) | Class                                                |
| ------------------------------------------------ | ---------------------------------------------------- |
| `DEFAULT` (fill, and readable coloured text)     | `bg-primary`, `text-primary`                         |
| `foreground` (text on `DEFAULT`)                 | `text-primary-foreground`                            |
| `hover`, `active`                                | `hover:bg-primary-hover`, `active:bg-primary-active` |
| `subtle` (tinted background)                     | `bg-primary-subtle`                                  |

Neutral keys, named as in shadcn/ui:

- `background` / `foreground`, `surface`;
- `muted` / `mutedForeground`;
- `border` (dividers), `input` (control outlines), `ring` (focus);
- `disabledForeground`.

Tailwind's own numeric classes (`bg-indigo-300`) keep working.

## Hooks

```tsx
import { setMode, useTheme, useToken } from 'tw-fuse/react'

const { mode, resolvedMode, setMode } = useTheme() // mode: 'light' | 'dark' | 'system'
const t = useToken()
t.color.primary.DEFAULT // the value for the current mode, typed with your colour names
t.cssVar.color.primary.DEFAULT // 'var(--fuse-primary)', for inline styles that follow the mode
```

- Outside React, import `tokens` from the generated `theme.ts`.
- `useToken()` returns the same object while the mode stays, so it can sit in an effect's dependencies. In a long
  list, prefer classes (`text-primary`) to calling it in every row.
- The mode lives in `data-mode` on `<html>` and is remembered in `localStorage` (`tw-fuse-mode`); another tab of
  the same site follows a change.
- `system` follows the OS. Until the user picks a mode, the app uses `defaultMode` from the config (`'system'` by
  default). A light-only app sets `defaultMode: 'light'` and never calls `setMode('dark')`: a dark OS then never
  turns it dark, on load or later.
- Transitions are off for the moment of a switch, so every colour changes at once.
- `dark:` utilities follow the mode of `<html>` only: a `data-mode` on an inner element changes nothing.

## Layer order

`layers` in the config sets the cascade order. `'library'` stands for the library's own layer. The default, `['theme', 'base', 'library', 'components', 'utilities']`, lets plain utilities beat library styles.

- **Library after `utilities`:** allowed. Then only `!` utilities beat the library: `w-full` on an antd
  InputNumber, or `rounded-full px-6` on a Button, stop working without any message.
- **Library before `base`:** refused, because Tailwind's preflight would wipe the library.

Change `layers`, then run `generate` again: it rewrites the `@layer` statement.

## Server rendering (Next.js App Router)

Set `ssr: 'next'`. The server entries need one more package each; `generate` names it when it is missing:

| Library | Extra package                                   |
| ------- | ----------------------------------------------- |
| antd    | `@ant-design/nextjs-registry@^1`                |
| MUI     | `@mui/material-nextjs@^9`, `@emotion/cache@^11` |
| Mantine | none                                            |
| Chakra  | `@emotion/cache@^11`                            |

Then:

```tsx
// app/layout.tsx
import { FuseProvider, ModeScript } from '../tw-fuse/provider'
import './app.css'

export default function RootLayout({ children }) {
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

- `suppressHydrationWarning` is needed because `ModeScript` sets the mode attributes before React hydrates.
- `ModeScript` (from the generated `provider.tsx`) carries the config's `defaultMode`. With a strict
  Content-Security-Policy, pass the nonce: `<ModeScript nonce={nonce} />`.
- With antd, `generate` adds what antd's server output leaves out: its token variables (only those antd's styles
  read) and its component variables for dark mode. About 6 KB gzip; the header names the antd version. The dark
  component variables come from the config at `generate` time and stay ahead of antd's own: run `generate` after a
  change to `extensions`, and an `algorithm` passed in `options` does not reach them.
- On the server the mode is unknown, so `useToken` returns light values until hydration. Use `dark:` classes or
  `t.cssVar` for markup that differs by mode; a control that shows the stored mode is corrected at hydration.
- **`cacheComponents: true` (antd):** create-next-app turns it on, and `next build` then fails: every antd component
  reads `Math.random()` or the clock while rendering, which Next refuses to prerender. Render the provider at request
  time (`init`, and `generate` after a switch to antd, print this step):

  ```tsx
  import { Suspense } from 'react'
  import { connection } from 'next/server'

  async function AtRequest({ children }) {
    await connection()
    return children
  }

  // in <body>
  <Suspense><AtRequest><FuseProvider>{children}</FuseProvider></AtRequest></Suspense>
  ```

  The server HTML stays complete, but pages are rendered per request instead of prerendered. With `<Suspense>` alone
  the build passes too, but the server HTML is empty. MUI, Mantine and Chakra need none of this.

Next 16 only (the MUI entry uses `@mui/material-nextjs/v16-appRouter`). Tested with Next 16 and four libraries, both
with dark stored and with light stored on a dark OS: right layer order, no hydration errors, and every element of
the test page (button, input, table) has the same colours before and after hydration.

## Switching library

1. Change `library` in the config.
2. Run `npx tw-fuse generate`. It removes the old library's packages and installs the new one's, after one question, then writes the files. Say no, and the next `generate` asks again for as long as the old packages are in `package.json`.
3. `tsc` now points at every place that still imports the old library.

`useToken`, `useTheme` and the Tailwind classes keep working across the switch.

## Not promised

Each library keeps its own design for:

- font size and breakpoints (antd text 14px and `lg` 992px, Tailwind 16px and 1024px);
- control heights (antd 32, Mantine 36, MUI 36.5, Chakra 40 px);
- the active state (only antd has a colour for it);
- Chakra's disabled style (opacity only);
- the look of secondary buttons;
- which element `className` lands on (MUI and Mantine put it on a wrapper of the input).

Checkboxes keep a corner of at most 4px, so a large `radius` does not turn them into circles.

Library CSS outside any layer beats utilities whatever the order, with no message:

- **antd's icon colour (`.anticon`):** `text-danger` on the icon does nothing; put it on a wrapping `<span>`.
- **Mantine's `hidden-from` helpers:** same, they sit outside every layer.

With antd, the focus ring uses `colorPrimaryBorder`, so other parts that use that token (e.g. the Slider border) take the ring colour too.

Mantine's `Progress.Label` picks its text colour in JS for light mode, so it is hard to read on a fill in dark mode.

A utility also loses its colour silently when the colour is gone from the theme (`bg-success-subtle` after
removing `success`): Tailwind drops an unknown class without a message.

Tailwind's `transition-*` utilities take the library's speed (antd 200 ms, MUI 250 ms, Chakra 200 ms) so a div and a
button fade together. `prefers-reduced-motion` is up to each library and to your own `motion-reduce:` classes.

## Development

| Script                          | What it does                                                                                                  |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `npm run check`                 | Biome (format + lint), `tsc`, unit tests: run it before a commit                                              |
| `npm run format`                | fixes formatting                                                                                              |
| `npm test`                      | unit tests (`test/unit/`, same tree as `src/`)                                                                |
| `npm run coverage`              | unit tests with coverage; fails under 100% of lines in `src/**/*.ts`                                          |
| `npm run size`                  | builds, then checks the size budgets, the run-time import rule and the package exports                        |
| `npm run e2e -- <lib> [--next]` | Playwright against the Vite fixture, or the Next.js one with `--next`                                         |
| `npm run codegen`               | rewrites `src/runtime/mode-attributes.gen.ts` from the adapter manifests (runs before test, build, typecheck) |

`npm run e2e -- <lib> gallery` opens nearly every component of a library in light and dark and checks that text is
readable (axe), controls stand out (3:1) and checkboxes are not circles. What a library does on purpose is listed with
its reason in `test/e2e/gallery.spec.ts`; a component it exports that the gallery lacks fails the test. `SHOTS=<folder>`
keeps screenshots: look at them after a library update, the rules do not see everything.

The lint rules (names of two letters or more, no magic numbers, functions up to 30 lines, no nested ternaries)
are in `biome.json`.

### Adding a library

Nothing in `src/` outside `src/adapters/` changes; the CLI, the config check, the build entries and the size
script read the registry.

1. A folder `src/adapters/<lib>/` with `manifest.ts` (the `Adapter` object of `src/adapters/contract.ts`),
   `translate.ts`, `provider.tsx`, `next.tsx` and an `index.ts` that exports the manifest.
2. One line in the registry `src/adapters/index.ts`.
3. `package.json`: the two `exports` entries (`./<lib>`, `./<lib>/next`; `npm run size` fails until they are
   there), the library's packages in `peerDependencies` + `peerDependenciesMeta` (optional), so the build keeps
   them external, and in `devDependencies` for the tests.
4. `npm run codegen` if the manifest sets `modeAttributes`.
5. An e2e kit: `test/e2e/fixtures/vite/src/kits/<lib>.tsx`, and a gallery of its components:
   `test/e2e/fixtures/vite/src/gallery/<lib>.tsx`.

`test/unit/adapters/fifth-adapter.test.ts` shows a fifth library going through `generate` with only steps 1–2.

## License

MIT
