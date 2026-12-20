# tw-fuse

One theme for Tailwind CSS v4 and your component library: antd, MUI, Mantine or Chakra UI.

Name a few colours. tw-fuse picks readable steps for light and dark, then generates the CSS and the provider that give
Tailwind's classes and the library's components the same look.

```tsx
<Button type="primary">Save</Button> // antd, in your colour
<div className="bg-primary text-primary-foreground">…</div> // Tailwind, the same colour
<Button className="rounded-full px-8">Save</Button> // utilities win, without !
```

- One config for colours, radius, font and dark mode
- Text at 4.5:1 and control outlines at 3:1, in light and dark
- No flash in dark mode, with server rendering too
- The same hooks and class names whatever the library

> Nearly every component of the four libraries is checked, but no large production app has used it yet.
> Read the [changelog](CHANGELOG.md) before you update.

## Install

Needs Node 22.18 or later, React 19, Tailwind v4 already set up, and one of antd 6, MUI 9.1, Mantine 9 or Chakra UI 3.

```bash
npm i -D tw-fuse
npx tw-fuse init
```

`init` asks for the library, the CSS entry and the primary colour (a Tailwind palette or your own `#hex`), with the
arrow keys. Then it writes the config, installs the library, generates `tw-fuse/` and points your CSS entry at it. It
lists what it did, then the next steps, if any.

It also wraps your app in `FuseProvider` (Vite's `src/main.tsx`; in Next.js `app/layout.tsx`, see
[docs/nextjs.md](docs/nextjs.md)) and removes create-next-app's template CSS. It asks first; `--yes` says yes, and
without a terminal it leaves both as next steps. A file of another shape is left as it is, and the step says what to
add:

```tsx
import { FuseProvider } from '../tw-fuse/provider'

root.render(
  <FuseProvider>
    <App />
  </FuseProvider>,
)
```

## Configure

```ts
// tw-fuse.config.ts
import type { Config } from 'tw-fuse'

export default {
  library: 'antd',
  theme: {
    primary: '#7c63ff', // or a Tailwind palette: 'indigo'
    colors: { success: 'green', warning: 'amber', info: 'sky' },
    radius: 8,
  },
} satisfies Config
```

After a change, run `npx tw-fuse generate`. Commit the generated files, but never edit them.

| To change                        | Edit                                      |
| -------------------------------- | ----------------------------------------- |
| A colour, the radius, the font   | `theme` ([all fields](docs/theme.md))     |
| One value, in light or dark only | `theme.override`                          |
| Something only the library has   | `extensions` ([rules](docs/libraries.md)) |
| Something only Tailwind has      | `@theme inline` in your CSS               |

## Use

Classes: `bg-primary`, `hover:bg-primary-hover`, `bg-primary-subtle`, `text-muted-foreground`, `bg-surface`,
`border-border` … ([all names](docs/theme.md#class-names)).

```tsx
import { useTheme, useToken } from 'tw-fuse/react'

const { mode, setMode } = useTheme() // 'light' | 'dark' | 'system', remembered
const color = useToken().color.primary.DEFAULT // the value in the current mode
```

For a light-only app, set `defaultMode: 'light'` in the config. [More on modes and hooks](docs/theme.md#dark-mode-and-hooks).

## Commands

| Command                        | What it does                                                            |
| ------------------------------ | ----------------------------------------------------------------------- |
| `npx tw-fuse init`             | Sets up a project; `--library`, `--css` and `--primary` skip a question |
| `npx tw-fuse generate`         | Writes the files, and swaps the packages after a change of `library`    |
| `npx tw-fuse generate --watch` | The same on every save                                                  |
| `npx tw-fuse generate --check` | Writes nothing; exits 1 when the files are out of date (for CI)         |

`generate` prints the colours picked for light and dark, what the library follows and what stays Tailwind only, then
warnings with the file and line, and numbered next steps. `init` prints the colours and a list of what it did instead.

Switching library carries over the theme, the classes and the hooks: `generate` prints `Library switch: antd → mui`
and the commands that swap the packages. Your components still need rewriting.

## Uninstall

1. Remove `<FuseProvider>` (and `<ModeScript>` in Next.js) and the imports from `tw-fuse/react`. Wrap the app in the
   library's own provider if it needs one.
2. In your CSS entry, replace the `tw-fuse.css` import with `@import "tailwindcss";`.
3. Delete `tw-fuse/` and `tw-fuse.config.ts`, then run `npm uninstall tw-fuse`. The library stays.

## More

- [Theme, class names, modes and config](docs/theme.md)
- [Library settings and known limits](docs/libraries.md)
- [Next.js](docs/nextjs.md)
- [Token files (DTCG)](docs/token-file.md)
- [Contributing](CONTRIBUTING.md)

[MIT](LICENSE)
