# Theme

Every field of `theme` is optional:

| Field                       | Accepts                                                                                  | Default                          |
| --------------------------- | ---------------------------------------------------------------------------------------- | -------------------------------- |
| `primary`, `danger`, `gray` | A Tailwind palette (`'indigo'`), one of your `palettes`, a `'#hex'` colour, or 11 steps  | `'blue'`, `'red'`, `'stone'`     |
| `colors`                    | More colours by role: `{ success: 'emerald' }`, same values as above                     | none                             |
| `palettes`                  | Your palettes by name: `{ brand: '#7c63ff' }` or `{ brand: { 50: '#…', …, 950: '#…' } }` | none                             |
| `radius`                    | Pixels (the neighbours on Tailwind's scale become sm and lg), or `{ sm, md, lg }`        | 4 / 6 / 8                        |
| `font`                      | A font stack                                                                             | Tailwind's `--font-sans`         |
| `z`                         | `{ sticky, modal, popover, toast, tooltip }`, increasing                                 | 1100 / 1400 / 1500 / 1700 / 1800 |
| `focus`, `spacing`          | `{ width, offset }` in pixels; the spacing unit in pixels                                | 2 and 2; 4                       |
| `motion`                    | `{ duration, easing }`: milliseconds and a CSS timing function, see [Motion](#motion)    | the library's own                |
| `override`                  | `{ light, dark }`: replace a picked value, `{ dark: { mutedForeground: 'gray.300' } }`   | none                             |

**Set the status colours you use.** A name missing from `colors` keeps the library's own colour, which nobody checked:
antd's default warning text is 1.8:1 on white. `init` writes `success`, `warning` and `info` for you.

Don't set `--fuse-*` variables in your own CSS: Tailwind follows them, the library does not.

The theme can also be a design-token file: see [token-file.md](token-file.md).

## Why the button is not exactly your brand colour

A fill has to carry text, so tw-fuse takes the step closest to 500 that is readable. `#7c63ff` at 500 fills buttons with
step 600 in light mode. `generate` says so, and names the way to force your colour:
`override: { light: { primary: { DEFAULT: 'primary.500' } } }` (a palette made from your own colour takes the role's
name). It then lists every pair that falls below the minimum.

## Radius and spacing

- `radius` is the middle step, `md`. A number takes its neighbours on Tailwind's scale as `sm` and `lg`: `radius: 16`
  gives 12 / 16 / 24.
- antd uses `sm` on small buttons and `lg` on large buttons and `Card`. Chakra's `Card` takes `lg`. MUI uses `md`
  everywhere.
- Bare `rounded` is `rounded-md`, the configured radius.
- `spacing` rescales every Tailwind utility built on it, not only gaps: `p-*`, `w-*`, `h-*`, `max-w-*`, `leading-*`.
  With `spacing: 16`, `max-w-328` is 5248px.
- Only MUI follows `spacing`. antd, Mantine and Chakra keep their own: with Chakra and `spacing: 16`, Tailwind's `p-1`
  is 16px and Chakra's `p="1"` 4px.

## Motion

`theme.motion` sets one speed for the library's transitions and Tailwind's default one (`transition`,
`transition-colors` … without a `duration-*` class):

```ts
theme: { motion: { duration: 200, easing: 'ease-out' } }
```

| Library | What follows it                                                                                                    |
| ------- | ------------------------------------------------------------------------------------------------------------------ |
| antd    | `motionDurationMid` and `motionEaseInOut`                                                                          |
| MUI     | `transitions.duration` (`short`, `standard`, `enteringScreen`, `leavingScreen`) and `transitions.easing.easeInOut` |
| Mantine | `Collapse` only: Mantine has no theme-wide transition, so `Transition` and `transitionProps` keep theirs           |
| Chakra  | `durations.moderate`, and the easing of Chakra's own parts                                                         |

Without `motion`, each library keeps its own speed and Tailwind's default transition follows it: antd 200ms, MUI 250ms,
Mantine 250ms `ease`, Chakra 200ms `ease`. A key you leave out keeps the library's value.

**Reduced motion.** When the OS asks for reduced motion (`prefers-reduced-motion: reduce`), Tailwind's default
transition and the libraries' transitions stop. `duration-*` and `animate-*` classes keep running: add `motion-reduce:`
where they matter. MUI needs 9.1 or later for this. To keep the motion anyway:

| Library | Keep the motion                                                                                    |
| ------- | -------------------------------------------------------------------------------------------------- |
| antd    | `extensions.antd.token.motion: true`                                                               |
| MUI     | `extensions.mui.motion.reducedMotion: 'never'`, or `disablePrefersReducedMotion` on one transition |
| Mantine | `extensions.mantine.respectReducedMotion: false`                                                   |

## Breakpoints

Tailwind and the library each keep their own breakpoints by default: antd's `lg` is 992px, Tailwind's 1024px. With
`breakpoints: 'library'` in the config, tw-fuse.css replaces Tailwind's breakpoints with the library's names and widths:

| Library | Breakpoints                                                                                |
| ------- | ------------------------------------------------------------------------------------------ |
| antd    | `sm` 576, `md` 768, `lg` 992, `xl` 1200, `xxl` 1600, `xxxl` 1920                           |
| MUI     | `sm` 600, `md` 900, `lg` 1200, `xl` 1536; no `2xl`                                         |
| Mantine | `xs` 576, `sm` 768, `md` 992, `lg` 1200, `xl` 1408: each name sits one step off Tailwind's |
| Chakra  | `sm` 480, `md` 768, `lg` 1024, `xl` 1280, `2xl` 1536                                       |

- Every `sm:`, `md:` and `lg:` class in the app moves. A name the library lacks (`2xl:` with antd) stops matching.
- tw-fuse takes the library's default widths. Breakpoints you change through `extensions` do not reach Tailwind.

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

Tailwind's own classes (`bg-indigo-300`) keep working.

**Which one where:**

| Where                                      | Use                                                     |
| ------------------------------------------ | ------------------------------------------------------- |
| A component with a colour prop             | the prop: `color="primary"`                             |
| A component that draws in `currentColor`   | a class: `text-primary`                                 |
| A prop that takes a colour (`sx`, `style`) | `useToken().cssVar.color.primary.DEFAULT`               |
| A canvas (Chart.js)                        | `useToken().color.primary.DEFAULT`, a hex for this mode |

## Dark mode and hooks

- The choice is remembered in `localStorage`, and other tabs follow it. `system` follows the OS.
- **Light only:** set `defaultMode: 'light'` and never call `setMode('dark')`. A dark OS then never turns the app dark.
- `<html>` carries `data-mode` and the class `light` or `dark`. A `data-mode` on an inner element changes nothing.
- `useToken()` returns the same object while the mode stays, so it can sit in an effect's dependencies. In a long list,
  prefer classes to calling it in every row.
- `useToken().cssVar.color.primary.DEFAULT` is `'var(--fuse-primary)'`, for inline styles that follow the mode.
- `useToken().motion` is `{ duration, easing }`, what Tailwind's `transition` runs at (ms), for a JS animation that
  should move with the rest. It does not drop to 0 under reduced motion: use `cssVar.motion.duration`
  (`var(--fuse-duration)`, which `tw-fuse.css` zeroes then), or your animation library's own reduced-motion switch.
- `useToken().breakpoints` holds the widths in px where `sm:`, `md:` … switch (the library's with
  `breakpoints: 'library'`), typed with their names, for `matchMedia`: `` `(min-width: ${t.breakpoints.md}px)` ``.
- Outside React, import `tokens` from the generated `theme.ts`.

**Animate the switch.** `setMode` writes `<html>` before it returns, so it works inside a View Transition:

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

| Field         | What it does                                                                        |
| ------------- | ----------------------------------------------------------------------------------- |
| `library`     | `'antd'`, `'mui'`, `'mantine'` or `'chakra'`                                        |
| `defaultMode` | The mode until the user picks one: `'system'` (default), `'light'` or `'dark'`      |
| `breakpoints` | `'tailwind'` (default) or `'library'`, see [Breakpoints](#breakpoints)              |
| `outDir`      | Where the three files go; `tw-fuse/` by default                                     |
| `ssr`         | `'next'` for server rendering, see [nextjs.md](nextjs.md)                           |
| `extensions`  | Settings only the library has, under its key only, see [libraries.md](libraries.md) |
| `layers`      | The order of the cascade layers, see [libraries.md](libraries.md#layer-order)       |

`init` and `generate` ask before they install anything: `--yes` agrees, `--no-install` only prints the commands.
`generate` also warns about unknown keys, colours below the minimum and hand edits it replaces, each with the file to
change (and the line, for a key the config names once). Types are for `tsc`, so run both: `npx tw-fuse generate && npx tsc --noEmit`.
