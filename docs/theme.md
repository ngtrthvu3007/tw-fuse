---
description: "Everything you can set in tw-fuse.config.ts: colours, radius, spacing, motion, breakpoints and dark mode, plus the Tailwind classes and React hooks you get."
---

# Theme

This page covers everything you can set in `tw-fuse.config.ts`, and the classes and hooks you get from it.

```ts
import type { Config } from 'tw-fuse'

export default {
  library: 'mui',
  theme: {
    primary: 'teal',
    colors: { success: 'green', warning: 'amber', info: 'sky' },
    radius: 12,
    font: 'Inter',
  },
} satisfies Config
```

Every field of `theme` is optional. A palette is 11 shades, 50 to 950, like Tailwind's.

| Field                       | Accepts                                                                                      | Default                          |
| --------------------------- | -------------------------------------------------------------------------------------------- | -------------------------------- |
| `primary`, `danger`, `gray` | A Tailwind palette (`'indigo'`), one of your `palettes`, a `'#hex'` colour, or all 11 shades | `'blue'`, `'red'`, `'stone'`     |
| `colors`                    | More colours by role: `{ success: 'emerald' }`, same values as above                         | none                             |
| `palettes`                  | Your palettes by name: `{ brand: '#7c63ff' }` or `{ brand: { 50: '#…', …, 950: '#…' } }`     | none                             |
| `radius`                    | Pixels (the neighbours on Tailwind's scale become sm and lg), or `{ sm, md, lg }`            | 4 / 6 / 8                        |
| `font`                      | A font stack                                                                                 | Tailwind's `--font-sans`         |
| `z`                         | `{ sticky, modal, popover, toast, tooltip }`, increasing                                     | 1100 / 1400 / 1500 / 1700 / 1800 |
| `focus`                     | `{ width, offset }` of the focus ring, in pixels                                             | 2 and 2                          |
| `spacing`                   | The spacing unit, in pixels                                                                  | 4                                |
| `motion`                    | `{ duration, easing }`: milliseconds and a CSS timing function, see [Motion](#motion)        | the library's own                |
| `override`                  | `{ light, dark }`: replace a picked value, `{ dark: { mutedForeground: 'gray.300' } }`       | none                             |

- **Set every status colour you use.** A name missing from `colors` keeps the library's own colour, which nobody
  checked. antd's default warning text is 1.8:1 on white. `init` writes `success`, `warning` and `info` for you.
- **Changing `surface`? Check `muted` and `subtle` too.** They keep the values picked for the default surface, so on a
  darker one they can look white. `generate` lists the ones to change; hover tints follow `subtle` on their own.
- **Don't set `--fuse-*` variables in your own CSS.** Tailwind follows them, the library does not.
- **Prefer a design-token file?** See [Token files](token-file.md).

## Why the button is not exactly your brand colour

Buttons have text on them, so tw-fuse uses the shade of your colour closest to 500 that keeps the text readable. With
`#7c63ff` at 500, light-mode buttons get the 600 shade. `generate` tells you, and shows how to force your colour:

```ts
override: { light: { primary: { DEFAULT: 'primary.500' } } }
```

When you give a hex, tw-fuse builds a palette and names it after the role, so your colour is `primary.500`. `generate`
also lists every pair below the minimum contrast.

## Radius and spacing

**Radius.** `radius` is the middle step, `md`. A number takes its neighbours on Tailwind's scale as `sm` and
`lg`: `radius: 16` gives 12 / 16 / 24.

- antd uses `sm` on small buttons, `lg` on large buttons and `Card`.
- Chakra UI's `Card` uses `lg`.
- MUI uses `md` everywhere.
- Bare `rounded` is `rounded-md`, your configured radius.

**Spacing.** `spacing` rescales every Tailwind utility built on it, not just gaps: `p-*`, `w-*`, `h-*`, `max-w-*`,
`leading-*`. With `spacing: 16`, `max-w-328` is 5248px.

Only MUI follows `spacing`. antd, Mantine and Chakra keep their own. With Chakra and `spacing: 16`, Tailwind's `p-1` is
16px but Chakra's `p="1"` is 4px.

## Motion

`theme.motion` sets one speed for the library's transitions and Tailwind's default one (`transition`,
`transition-colors` and so on, without a `duration-*` class).

```ts
theme: { motion: { duration: 200, easing: 'ease-out' } }
```

| Library | What follows it                                                                                                    |
| ------- | ------------------------------------------------------------------------------------------------------------------ |
| antd    | `motionDurationMid` and `motionEaseInOut`                                                                          |
| MUI     | `transitions.duration` (`short`, `standard`, `enteringScreen`, `leavingScreen`) and `transitions.easing.easeInOut` |
| Mantine | `Collapse` only: Mantine has no theme-wide transition, so `Transition` and `transitionProps` keep theirs           |
| Chakra  | `durations.moderate`, and the easing of Chakra's own parts                                                         |

Without `motion`, each library keeps its own speed and Tailwind's default transition matches it: antd 200ms, MUI 250ms,
Mantine 250ms `ease`, Chakra 200ms `ease`. A key you leave out keeps the library's value.

### Reduced motion

When the OS asks for reduced motion (`prefers-reduced-motion: reduce`), Tailwind's default transition and the
libraries' transitions stop. MUI needs 9.1 or later for this.

`duration-*` and `animate-*` classes keep running. Add `motion-reduce:` where that matters.

To keep the motion anyway:

| Library | Keep the motion                                                                                    |
| ------- | -------------------------------------------------------------------------------------------------- |
| antd    | `extensions.antd.token.motion: true`                                                               |
| MUI     | `extensions.mui.motion.reducedMotion: 'never'`, or `disablePrefersReducedMotion` on one transition |
| Mantine | `extensions.mantine.respectReducedMotion: false`                                                   |

## Breakpoints

By default, Tailwind and the library keep their own breakpoints: antd's `lg` is 992px, Tailwind's 1024px. Set
`breakpoints: 'library'` in the config and tw-fuse.css replaces Tailwind's breakpoints with the library's names and
widths:

| Library | Breakpoints                                                                                |
| ------- | ------------------------------------------------------------------------------------------ |
| antd    | `sm` 576, `md` 768, `lg` 992, `xl` 1200, `xxl` 1600, `xxxl` 1920                           |
| MUI     | `sm` 600, `md` 900, `lg` 1200, `xl` 1536; no `2xl`                                         |
| Mantine | `xs` 576, `sm` 768, `md` 992, `lg` 1200, `xl` 1408: each name sits one step off Tailwind's |
| Chakra  | `sm` 480, `md` 768, `lg` 1024, `xl` 1280, `2xl` 1536                                       |

Before you switch:

- Every `sm:`, `md:` and `lg:` class in your app moves.
- A name the library doesn't have stops matching, for example `2xl:` with antd.
- tw-fuse uses the library's default widths. Breakpoints you change through `extensions` don't reach Tailwind.

## Class names

| For `primary`, `danger` and your `colors` | Class                                                |
| ----------------------------------------- | ---------------------------------------------------- |
| `DEFAULT`: the fill, and coloured text    | `bg-primary`, `text-primary`                         |
| `foreground`: text on the fill            | `text-primary-foreground`                            |
| `hover`, `active`                         | `hover:bg-primary-hover`, `active:bg-primary-active` |
| `subtle`: a pale tint                     | `bg-primary-subtle`                                  |

| Neutral                    | For                           |
| -------------------------- | ----------------------------- |
| `bg-background`            | the page                      |
| `text-foreground`          | text on the page              |
| `bg-surface`               | cards, menus, dialogs, inputs |
| `bg-muted`                 | a quiet fill                  |
| `text-muted-foreground`    | secondary text                |
| `border-border`            | dividers                      |
| `border-input`             | outlines of controls          |
| `ring-ring`                | the focus ring                |
| `text-disabled-foreground` | disabled text                 |

Tailwind's own classes, like `bg-indigo-300`, still work.

In `useToken()`, the same names are camelCase: `muted-foreground` → `mutedForeground`, and the plain colour is
`DEFAULT`.

**Which one where:**

| Where                                      | Use                                                     |
| ------------------------------------------ | ------------------------------------------------------- |
| A component with a colour prop             | the prop: `color="primary"`                             |
| A component that draws in `currentColor`   | a class: `text-primary`                                 |
| A prop that takes a colour (`sx`, `style`) | `useToken().cssVar.color.primary.DEFAULT`               |
| A canvas (Chart.js)                        | `useToken().color.primary.DEFAULT`, a hex for this mode |

## Dark mode and hooks

```tsx
import { useTheme } from 'tw-fuse/react'

function ModeSwitch() {
  const { resolvedMode, setMode } = useTheme() // resolvedMode: 'light' | 'dark'
  return <button onClick={() => setMode(resolvedMode === 'dark' ? 'light' : 'dark')}>Toggle dark mode</button>
}
```

`useTheme()` also returns `mode`, the user's choice: `'light'`, `'dark'` or `'system'`. `resolvedMode` is what's on
screen.

- The user's choice is saved in `localStorage`, and other tabs follow it. `system` follows the OS.
- `<html>` gets `data-mode` and the class `light` or `dark`. A `data-mode` on an inner element does nothing.
- **Light only?** Set `defaultMode: 'light'` and never call `setMode('dark')`. A dark OS then never turns your app dark.

**What `useToken()` gives you:**

- It returns the same object until the mode changes, so you can put it in a `useEffect` dependency list. In a long
  list, use classes instead of calling it in every row.
- `cssVar.color.primary.DEFAULT` is `'var(--fuse-primary)'`. Use it in inline styles that should follow the mode.
- `motion` is `{ duration, easing }`: the speed Tailwind's `transition` runs at (ms). Use it for a JS animation that
  should move with the rest. It does not drop to 0 under reduced motion: use `cssVar.motion.duration`
  (`var(--fuse-duration)`, which `tw-fuse.css` sets to 0 then), or your animation library's own reduced-motion switch.
- `breakpoints` holds the widths in px where `sm:`, `md:` and so on switch (the library's widths with
  `breakpoints: 'library'`), typed by name. Use them with `matchMedia`:
  `` `(min-width: ${t.breakpoints.md}px)` ``.

Outside React, import `tokens` from the generated `theme.ts`.

### Animate the switch

`setMode` updates `<html>` before it returns, so you can wrap it in a View Transition:

```tsx
const { setMode } = useTheme()
const switchTo = (mode: 'light' | 'dark') =>
  document.startViewTransition ? document.startViewTransition(() => setMode(mode)) : setMode(mode)
```

```css
@media (prefers-reduced-motion: no-preference) {
  ::view-transition-old(root) { animation: none; }
  ::view-transition-new(root) { animation: reveal 400ms ease-out; }
}
@keyframes reveal {
  from { clip-path: circle(0 at top right); }
  to { clip-path: circle(150% at top right); }
}
```

## The rest of the config

Top-level fields besides `theme`:

| Field         | What it does                                                                     |
| ------------- | -------------------------------------------------------------------------------- |
| `library`     | `'antd'`, `'mui'`, `'mantine'` or `'chakra'`                                     |
| `defaultMode` | The mode until the user picks one: `'system'` (default), `'light'` or `'dark'`   |
| `breakpoints` | `'tailwind'` (default) or `'library'`, see [Breakpoints](#breakpoints)           |
| `outDir`      | Where the three files go; `tw-fuse/` by default                                  |
| `ssr`         | `'next'` for server rendering, see [Next.js](nextjs.md)                          |
| `extensions`  | Settings only the library has, under its key only, see [Libraries](libraries.md) |
| `layers`      | The order of the cascade layers, see [Layer order](libraries.md#layer-order)     |

`generate` doesn't type-check `extensions`; your `tsc` does. Run both:

```sh
npx tw-fuse generate && npx tsc --noEmit
```

CLI options: see [Getting started](./getting-started#commands).
