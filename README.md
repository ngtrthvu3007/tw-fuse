<p align="center">
  <img src="https://raw.githubusercontent.com/ngtrthvu3007/tw-fuse/main/docs/logo.svg" width="88" height="88" alt="" />
</p>

<h1 align="center">tw-fuse</h1>

<p align="center">
  One theme for Tailwind CSS v4 and your component library: antd, MUI, Mantine or Chakra UI.
</p>

<p align="center">
  <a href="https://ngtrthvu3007.github.io/tw-fuse/"><strong>Docs</strong></a> ·
  <a href="https://ngtrthvu3007.github.io/tw-fuse/getting-started">Get started</a> ·
  <a href="https://github.com/ngtrthvu3007/tw-fuse/issues/new/choose">Report a bug</a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/tw-fuse"><img src="https://img.shields.io/npm/v/tw-fuse" alt="npm version" /></a>
  <a href="https://github.com/ngtrthvu3007/tw-fuse/actions/workflows/ci.yml"><img src="https://github.com/ngtrthvu3007/tw-fuse/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT licence" /></a>
</p>

<p align="center">
  <img src="https://raw.githubusercontent.com/ngtrthvu3007/tw-fuse/main/docs/media/mui.gif" width="900" alt="Changing the primary colour, the radius and the mode: Tailwind's classes and MUI's components change together" />
</p>

Tailwind and a component library each keep their own theme. Change the brand colour and you change it twice; turn on
dark mode and they disagree; their stylesheets fight over which rule wins. tw-fuse writes both from one config:

```tsx
<Button type="primary">Save</Button> // antd, in your colour
<div className="bg-primary text-primary-foreground">…</div> // Tailwind, the same colour
<Button className="rounded-full px-8">Save</Button> // utilities win, without !
```

- **One config** for colours, radius, font, motion and dark mode.
- **Readable by default:** text at 4.5:1 and control outlines at 3:1, in light and dark. `generate` says when your own
  colour had to move a step to get there.
- **No flash in dark mode**, with server rendering too.
- **The same class names and hooks** whatever the library, so switching library keeps your theme and your Tailwind code.

## Quick start

<!-- #region quick-start -->
Needs Node 22.18 or later, React 19 and Tailwind v4 already set up; with Next.js, version 16 and the App Router.

```bash
npm i tw-fuse
npx tw-fuse init
```

With another package manager:

| pnpm                     | yarn                | bun                 |
| ------------------------ | ------------------- | ------------------- |
| `pnpm add tw-fuse`       | `yarn add tw-fuse`  | `bun add tw-fuse`   |
| `pnpm exec tw-fuse init` | `yarn tw-fuse init` | `bunx tw-fuse init` |

tw-fuse reads your lockfile and installs the library with the same package manager. In the rest of the docs, read
`npx tw-fuse` as your manager's way to run it.

`init` asks you to pick the library, the CSS file and the primary colour (a Tailwind palette or your own `#hex`).
Then it:

1. writes `tw-fuse.config.ts` and installs the library;
2. generates `tw-fuse/` and points your CSS entry at it;
3. adds `FuseProvider` to your app root, and in Next.js `ModeScript` too;
4. removes create-next-app's template CSS that would override the theme.

It asks before it edits a file, and `--yes` says yes to everything. In CI or from an agent (no interactive terminal),
pass `--library`, and `--css` if several CSS files import Tailwind: `init` then prints the file edits as next steps
instead of making them.
<!-- #endregion quick-start -->

## Libraries

| Library   | Version | Next.js (`cacheComponents`)                     |
| --------- | ------- | ----------------------------------------------- |
| antd      | 6       | renders at request time ([how](docs/nextjs.md)) |
| MUI       | 9.1+    | static                                          |
| Mantine   | 9       | static                                          |
| Chakra UI | 3       | static                                          |

What each library follows, and what stays Tailwind only: [docs/libraries.md](docs/libraries.md).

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
| The speed of transitions         | `theme.motion`                            |
| One value, in light or dark only | `theme.override`                          |
| Something only the library has   | `extensions` ([rules](docs/libraries.md)) |
| Something only Tailwind has      | `@theme inline` in your CSS               |

## Use

Classes: `bg-primary`, `hover:bg-primary-hover`, `bg-primary-subtle`, `text-muted-foreground`, `bg-surface`,
`border-border` … ([all names](docs/theme.md#class-names)).

```tsx
import { useTheme, useToken } from 'tw-fuse/react'

const { mode, setMode } = useTheme() // 'light' | 'dark' | 'system', remembered
const t = useToken()
t.color.primary.DEFAULT // the hex in the current mode, for a canvas
t.cssVar.color.primary.DEFAULT // 'var(--fuse-primary)', for a style prop
t.motion.duration // the ms Tailwind's transition runs at
t.breakpoints.md // the px where md: switches
```

For a light-only app, set `defaultMode: 'light'`. [More on modes and hooks](docs/theme.md#dark-mode-and-hooks).

## Commands

<!-- #region commands -->
| Command                        | What it does                                                            |
| ------------------------------ | ----------------------------------------------------------------------- |
| `npx tw-fuse init`             | Sets up a project; `--library`, `--css` and `--primary` skip a question |
| `npx tw-fuse generate`         | Writes the files, and swaps the packages after a change of `library`    |
| `npx tw-fuse generate --watch` | The same on every save                                                  |
| `npx tw-fuse generate --check` | Writes nothing; exits 1 when the files are out of date (for CI)         |

Both commands take `--yes` (install and edit files without asking) and `--no-install` (only print the install
commands).

To switch library, change `library` and run `generate`: it swaps the packages and keeps the theme, the classes and the
hooks. Your components still need rewriting, and `extensions` written for the old library is refused until you move it.
<!-- #endregion commands -->

## Coding agents

<!-- #region coding-agents -->
Four skills teach a coding agent (Claude Code, Codex, Cursor and others that read `SKILL.md`) to set up tw-fuse,
change the theme, switch library and write UI that follows the theme:

```sh
npx skills add ngtrthvu3007/tw-fuse
```

Or copy the folders in [`skills/`](https://github.com/ngtrthvu3007/tw-fuse/tree/main/skills) into your agent's
skills folder (`.claude/skills/` for Claude Code). They read the docs of the version you installed.
<!-- #endregion coding-agents -->

## Status

Nearly every component of the four libraries is checked in light and dark, in Chromium, Firefox and WebKit: text
contrast, control outlines, pressed and keyboard focus, and hover in Chromium. No large production app has used it yet. Read the
[changelog](CHANGELOG.md) before you update.

Something look off? A hard-to-read colour, a component that ignores the theme, a confusing doc: please
[open an issue](https://github.com/ngtrthvu3007/tw-fuse/issues/new/choose). A screenshot is plenty.

## Uninstall

<!-- #region uninstall -->
1. Remove `<FuseProvider>` (and `<ModeScript>` in Next.js) and their import from the generated `tw-fuse/provider`, plus
   any `useTheme` or `useToken` import from `tw-fuse/react`. Wrap the app in the library's own provider if it needs one.
2. In your CSS entry, replace the `tw-fuse.css` import with `@import "tailwindcss";`.
3. Delete `tw-fuse/` and `tw-fuse.config.ts`, then run `npm uninstall tw-fuse`. The library stays.
<!-- #endregion uninstall -->

## More

The full docs are at **[ngtrthvu3007.github.io/tw-fuse](https://ngtrthvu3007.github.io/tw-fuse/)**. The pages also
live in this repo:

- [Theme](docs/theme.md): config, class names, modes and hooks
- [Libraries](docs/libraries.md): what each library follows, and known limits
- [Next.js](docs/nextjs.md)
- [Token files](docs/token-file.md)
- [Troubleshooting](docs/troubleshooting.md)
- [Contributing](CONTRIBUTING.md)

[MIT](LICENSE)
