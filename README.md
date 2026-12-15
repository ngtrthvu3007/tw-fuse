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
npm i -D https://github.com/ngtrthvu3007/tw-fuse/releases/download/v0.1.0/tw-fuse-0.1.0.tgz
npx tw-fuse init
```

`init` asks for the library and the primary colour, then:

1. writes `tw-fuse.config.ts`;
2. installs the library and tw-fuse;
3. generates `tw-fuse/tw-fuse.css`, `theme.ts`, `provider.tsx` at the project root;
4. replaces the `@import "tailwindcss";` line of your CSS entry with the import of `tw-fuse.css`, and prints the
   change. With several CSS files that import Tailwind it asks which one (`--css <path>` picks it).

Last step, by hand: wrap your app root once (`init` prints the import path for `src/main.tsx` or `app/layout.tsx`).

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
} satisfies Config
```

The three generated files are meant to be committed. Never edit them: change the config and run
`npx tw-fuse generate` again. `generate --watch` regenerates on every save.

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
| `primary`, `danger`, `gray` | A Tailwind palette name, or your own 11 steps `{ 50: '#…', …, 950: '#…' }`                    | `'blue'`, `'red'`, `'gray'`      |
| `colors`                    | More colours by role: `{ success: 'emerald' }`                                                | —                                |
| `radius`                    | px number (its neighbours on Tailwind's scale become sm / lg), or `{ sm, md, lg }`            | 4 / 6 / 8                        |
| `font`                      | A font stack                                                                                  | Tailwind's `--font-sans`         |
| `z`                         | `{ sticky, modal, popover, toast, tooltip }`, increasing                                      | 1100 / 1400 / 1500 / 1700 / 1800 |
| `focus`, `spacing`          | `{ width, offset }` px; spacing unit px                                                       | 2 / 2; 4                         |
| `override`                  | `{ light?, dark? }`: replace a picked value, e.g. `{ dark: { mutedForeground: 'gray.300' } }` | —                                |

Steps are picked to meet WCAG 2.2:

- text, including coloured text, is at least 4.5:1 on the page;
- control outlines and the focus ring are at least 3:1.

`generate` prints what it picked for each mode.

Library-only theme data goes in `extensions: { antd: { components: { Button: { controlHeight: 36 } } } }`. It is type-checked by your own `tsc`. Settings that need code (antd `locale`, MUI `styleOverrides` functions, `MantineProvider` props) go in `<FuseProvider options={…}>`. Don't nest a second provider of the library inside: it replaces tw-fuse's fixes.

`theme` can also be the path of a DTCG token file instead of the object: `theme: './design.dtcg.json'` (from the
project folder). The file is then the whole theme; library-only data stays in `extensions` in the config.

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
- The mode lives in `data-mode` on `<html>` and is remembered in `localStorage` (`tw-fuse-mode`).
- `system` follows the OS.

## Layer order

`layers` in the config sets the cascade order. `'library'` stands for the library's own layer. The default, `['theme', 'base', 'library', 'components', 'utilities']`, lets plain utilities beat library styles.

- **Library after `utilities`:** allowed. Then only `!` utilities beat the library.
- **Library before `base`:** refused, because Tailwind's preflight would wipe the library.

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
import { ModeScript } from 'tw-fuse/next'
import { FuseProvider } from '../tw-fuse/provider'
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
- With antd, `generate` adds antd's token variables to the CSS, about 5 KB gzip: antd's server output leaves them out.
- On the server the mode is unknown, so `useToken` returns light values until hydration. Use `dark:` classes or `t.cssVar` for markup that differs by mode.

Next 16 only (the MUI entry uses `@mui/material-nextjs/v16-appRouter`). Tested with Next 16 and four libraries, both with dark stored and with light stored on a dark OS: right layer order, right colours before hydration, no flash, no hydration errors.

## Switching library

1. Change `library` in the config.
2. Run `npx tw-fuse generate`. It removes the old library's packages and installs the new one's, after one question. Say no, and the next `generate` asks again for as long as the old packages are in `package.json`.
3. `tsc` now points at every place that still imports the old library.

`useToken`, `useTheme` and the Tailwind classes keep working across the switch.

## Not promised

Each library keeps its own design for:

- control heights (antd 32, Mantine 36, MUI 36.5, Chakra 40 px);
- the active state (only antd has a colour for it);
- Chakra's disabled style (opacity only);
- the look of secondary buttons;
- which element `className` lands on (MUI and Mantine put it on a wrapper of the input).

Library CSS outside any layer beats utilities whatever the order:

- **antd's icon colour (`.anticon`):** style a wrapping `<span>` instead.
- **Mantine's `hidden-from` helpers:** same, they sit outside every layer.

With antd, the focus ring uses `colorPrimaryBorder`, so other parts that use that token (e.g. the Slider border) take the ring colour too.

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
5. An e2e kit: `test/e2e/fixtures/vite/src/kits/<lib>.tsx`.

`test/unit/adapters/fifth-adapter.test.ts` shows a fifth library going through `generate` with only steps 1–2.

## License

MIT
