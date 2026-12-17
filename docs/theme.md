# Theme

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

Don't set `--fuse-*` variables in your own CSS: Tailwind follows them, the library does not.

The theme can also be a design-token file: see [token-file.md](token-file.md).

## Why the button is not exactly your brand colour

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

- The choice is remembered in `localStorage`, and other tabs follow it. `system` follows the OS.
- **Light only:** set `defaultMode: 'light'` and never call `setMode('dark')`. A dark OS then never turns the app dark.
- `<html>` carries `data-mode` and the class `light` or `dark`. A `data-mode` on an inner element changes nothing.
- `useToken()` returns the same object while the mode stays, so it can sit in an effect's dependencies. In a long list,
  prefer classes to calling it in every row.
- `useToken().cssVar.color.primary.DEFAULT` is `'var(--fuse-primary)'`, for inline styles that follow the mode.
- Outside React, import `tokens` from the generated `theme.ts`.

## The rest of the config

| Field         | What it does                                                                   |
| ------------- | ------------------------------------------------------------------------------ |
| `library`     | `'antd'`, `'mui'`, `'mantine'` or `'chakra'`                                   |
| `defaultMode` | The mode until the user picks one: `'system'` (default), `'light'` or `'dark'` |
| `outDir`      | Where the three files go; `tw-fuse/` by default                                |
| `ssr`         | `'next'` for server rendering, see [nextjs.md](nextjs.md)                      |
| `extensions`  | Settings only the library has, see [libraries.md](libraries.md)                |
| `layers`      | The order of the cascade layers, see [libraries.md](libraries.md#layer-order)  |

`init` and `generate` ask before they install anything: `--yes` agrees, `--no-install` only prints the commands.
`generate` also warns about unknown keys, colours below the minimum and hand edits it replaces. Types are for `tsc`, so
run both: `npx tw-fuse generate && npx tsc --noEmit`.
