---
name: tw-fuse-ui
description: Write or restyle UI in a tw-fuse project so it follows the shared theme in light and dark mode, using Tailwind classes, the component library and the tw-fuse React hooks. Use when the user asks to build or style a component, page or layout, add dark mode support, or read theme values in JavaScript in a project that has tw-fuse.config.ts.
---

# Write UI with tw-fuse

Tailwind and the component library read one theme. UI follows it when it uses the theme's names, never raw colours.

## Where the facts are

1. Find the installed package's folder from the project:
   `node -p "require('path').resolve(require.resolve('tw-fuse'), '../..')"` (in a workspace it may be hoisted to the root).
2. Read `docs/theme.md` there: "Class names" lists the Tailwind classes tw-fuse adds; "Dark mode and hooks" covers
   `useTheme()` and `useToken()`.
3. If that folder has no `docs/`, read
   `https://github.com/ngtrthvu3007/tw-fuse/blob/v<version>/docs/theme.md` with the `version` in that folder's `package.json`.

## Rules

- **Colours by role, not by palette step.** Use `bg-primary`, `text-primary-foreground`, `hover:bg-primary-hover`,
  `bg-primary-subtle`, `text-danger`, `bg-background`, `text-foreground`, `bg-muted`, `text-muted-foreground`,
  `border-border`, `border-input`, `ring-ring`. They switch with dark mode by themselves. A raw `bg-blue-600` or a
  hex does not, and it leaves the theme when the brand colour changes.
- **Radius and font from the theme:** `rounded-sm`, `rounded-md`, `rounded-lg` (and bare `rounded`) follow the theme's
  radius; `font-sans` is the theme's font.
- **Library components as they are.** Use the library's own props for variants (`color="primary"`,
  `variant="filled"`…); they already carry the theme. Do not override their colours with raw values in `sx`, `style` or classes; when a prop needs a colour, use
  `useToken().cssVar`.
- **Dark mode:** tw-fuse sets `data-mode` on `<html>`. Use Tailwind's `dark:` variant for the rare case a role class
  does not cover. To switch, call `setMode('light' | 'dark' | 'system')` from `useTheme()` in `tw-fuse/react`; do not
  add another dark-mode package.
- **Theme values in JavaScript** (canvas, charts, inline styles, animation, media queries): `useToken()` from
  `tw-fuse/react` gives the colours, radius, spacing, font, motion and breakpoints of the current mode, and
  `cssVar` gives the CSS variables. Prefer `cssVar` in styles so values follow the mode without a re-render.
- **A value the theme does not have:** change the theme (see the `tw-fuse-theme` skill), do not hard-code it.
- Never change the generated files in `tw-fuse/` by hand.

## Check

Look at the result in light and in dark mode. Text on a filled role (`bg-primary`) uses its `-foreground` class.
