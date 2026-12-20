---
name: tw-fuse-theme
description: Change a tw-fuse project's theme (brand or primary colour, other colours, gray, radius, spacing, font, motion, breakpoints, dark mode values, or the component library's own theme settings) and regenerate it. Use when the user asks to change colours, match a design or brand, make corners rounder or square, change the font, or tweak how antd, MUI, Mantine or Chakra components look in a project that has tw-fuse.config.ts.
---

# Change the theme

In a tw-fuse project the theme lives in one place: `tw-fuse.config.ts` (or the token file it points to). Tailwind
and the component library both read what `npx tw-fuse generate` writes from it.

## Where the facts are

Option names and allowed values change between versions; read the installed version's docs.

1. Find the installed package's folder from the project:
   `node -p "require('path').resolve(require.resolve('tw-fuse'), '../..')"` (in a workspace it may be hoisted to the root).
2. Read `docs/theme.md` there for every `theme` key (colours, gray, radius, spacing, font, motion, breakpoints,
   overrides), `docs/libraries.md` for what each library's `extensions` accepts, and `docs/token-file.md` when the
   config points to a design-token file.
3. If that folder has no `docs/`, read
   `https://github.com/ngtrthvu3007/tw-fuse/blob/v<version>/docs/<file>.md` with the `version` in that folder's `package.json`.
4. The config is typed (`satisfies Config`): the editor's type errors and `npx tw-fuse generate` both name a wrong key.

## Steps

1. Read `tw-fuse.config.ts` and note `library`.
2. Make the change in the config:
   - Shared values (colours, radius, font, motion…) go in `theme`. A colour is a Tailwind palette name or a hex.
   - A setting only the library has goes in `extensions.<library>`, the key of the configured library only.
   - A colour is a role (`primary`, `danger`…), not a Tailwind step: tw-fuse picks the steps that keep text
     readable in light and dark. A button is often a step darker than a hex you give; `docs/theme.md` says why
     and how to pin an exact value with an override.
3. Run `npx tw-fuse generate`.
4. Read its output. It prints the colours it picked and one warning per line with the file and, where known, the
   line. Fix each warning in the config and run `generate` again until it prints none you did not intend.
5. Run `npx tw-fuse generate --check` (exit 0) and look at a page in light and dark mode.

## Rules

- Never change `tw-fuse/theme.ts`, `tw-fuse/provider.tsx` or `tw-fuse/tw-fuse.css` by hand. The next `generate`
  replaces them and says so.
- Do not add the library's own theme API alongside (a second `createTheme`, `ConfigProvider theme`, `MantineProvider
  theme`): it fights the generated theme. Use `extensions.<library>`.
- Do not hard-code a colour in components to "fix" a theme: change the theme.
- Changing `library` is a different job: use the `tw-fuse-switch` skill.
