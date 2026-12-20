---
name: tw-fuse-setup
description: Add tw-fuse to a React or Next.js project that uses Tailwind CSS v4 with antd, MUI, Mantine or Chakra UI, so Tailwind and the component library share one theme. Use when the user asks to install, add, set up or initialise tw-fuse, or to make Tailwind and their component library use the same colours, radius, font or dark mode.
---

# Set up tw-fuse

tw-fuse writes one theme into Tailwind CSS v4 and into one component library (antd, MUI, Mantine or Chakra UI)
from a single `tw-fuse.config.ts`. `npx tw-fuse generate` turns that config into three files in `tw-fuse/`:
`tw-fuse.css`, `theme.ts` and `provider.tsx`. Those files are generated output.

## Where the facts are

The steps below are stable. Option values, palette names and per-library details are in the docs of the installed
version: read them instead of guessing.

1. Find the installed package's folder from the project:
   `node -p "require('path').resolve(require.resolve('tw-fuse'), '../..')"` (in a workspace it may be hoisted to the root).
2. Read `docs/<file>.md` in that folder: `docs/theme.md` (the config), `docs/libraries.md` (per library),
   `docs/nextjs.md` (App Router), `docs/token-file.md` (a design-token file).
3. If that folder has no `docs/`, read the same file on GitHub at the installed version's tag:
   `https://github.com/ngtrthvu3007/tw-fuse/blob/v<version>/docs/<file>.md`, where `<version>` is the `version` in
   that `package.json`.
4. `npx tw-fuse --help` lists the commands and options of the installed version.

## Before you start

- The project needs Tailwind CSS v4 (a CSS file that imports `tailwindcss`) and React. For Next.js, version 16 with the
  App Router. `init` stops and says so when Tailwind is missing; set Tailwind up first.
- **The project already themes its library** (MUI `createTheme`/`ThemeProvider`, antd `ConfigProvider` with a theme,
  `MantineProvider` with a theme, Chakra `createSystem`, or a dark-mode package such as next-themes): stop. Show the
  user what is there and propose what moves into `tw-fuse.config.ts`: colours, radius and font into `theme`, the
  rest of the library's own theme into `extensions.<library>`. Go on only once the user agrees, and remove the old
  provider only then.

## Steps

1. Install tw-fuse as a runtime dependency: `npm i tw-fuse` (or the project's package manager). Not `-D`: the
   provider and the hooks run in the app.
2. Run init without prompts, naming the library and the CSS entry:
   `npx tw-fuse init --library <antd|mui|mantine|chakra> --css <path to the CSS file that imports tailwindcss>`.
   Add `--primary <palette name or #hex>` when the user named a brand colour.
   - It installs the library's packages when it can (with `--yes`, or after asking in a terminal); otherwise it
     prints the install command as a next step. If you cannot install packages, add `--no-install` and give the
     user that command.
   - It points the CSS entry at `tw-fuse.css`, and asks before it edits the app root or removes template CSS;
     `--yes` accepts those. Without a terminal, pass
     `--yes` only when the user agreed to those edits.
3. Read what init printed. It lists what it did and the next steps. Do each next step it names.
4. Check the result:
   - The CSS entry imports `tw-fuse/tw-fuse.css` instead of `tailwindcss` directly.
   - The app root wraps the app in `FuseProvider` from the generated `tw-fuse/provider.tsx`.
   - Next.js: `ModeScript` from the generated `tw-fuse/provider` (not `tw-fuse/next`: the generated one carries the
     config's `defaultMode`) is in `<head>` and `<html>` has `suppressHydrationWarning`. With antd
     and `cacheComponents`, follow the `Suspense` and `connection()` wrapper in `docs/nextjs.md`.
5. Run `npx tw-fuse generate --check`. Exit 0 means the generated files match the config.
6. Start the app and look at one page in light and dark mode.

## Rules

- Change the theme only in `tw-fuse.config.ts` (or its token file), then run `npx tw-fuse generate`. Never change
  the three generated files by hand: the next `generate` replaces them, and the change is lost.
- `extensions` takes only the key of the configured library.
- Commit the generated files with the config.
- To theme components after setup, use the `tw-fuse-ui` skill; to change the theme, `tw-fuse-theme`.
