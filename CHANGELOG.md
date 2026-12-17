# Changelog

## Unreleased

- antd: the selected item of a dark Menu is readable in dark mode again (white on the light primary since 0.2.0).
- `generate` after a switch to antd with `ssr: 'next'` installs antd before it prebuilds the CSS, instead of failing
  with "Cannot find module 'antd'".
- Next.js with `cacheComponents` (on in create-next-app) and antd: `init` and `generate` print how to render the
  provider at request time, which keeps the server HTML complete.
- Mantine: every filled theme colour reads its token and foreground (danger was white on red-500 in dark mode); gray
  follows the theme's; checkbox and radio outlines use `input`; the default Avatar has a visible fill.
- MUI: Dialog, Menu and other raised surfaces keep the surface colour in dark mode (no white overlay).
- Chakra: every outlined field, checkbox and radio uses `input`; Chakra's own neutral tokens follow the theme's gray.
- antd: without `colors.info`, Progress, the processing Tag and Badge follow `primary` (they were antd's blue); a Switch
  that is off, Descriptions labels, text in a Progress bar and danger items of a dark Menu are readable.
- Chakra: Alert, Toast and invalid states use the theme's `danger`, `success`, `warning` and `info` (they were Chakra's
  red, green, orange and blue): `colorPalette="red"` is `danger` now, and the other three when the theme has them.
- MUI: the default Avatar and a selected ToggleButton are readable. Mantine: danger Menu items, the `white` variant, gray
  badges, Switch labels and coloured SegmentedControls are readable.
- Mantine and Chakra: a Switch that is off stands out on the page.
- `<html>` gets a `light` class in light mode: Chakra's `_light` styles did nothing without it, yours included. The chosen
  segment of a SegmentGroup and the tick of a finished subtle Step show again; so does the tick of Mantine's outlined
  Checkbox.
- antd, Mantine, Chakra: a large `radius` no longer turns checkboxes into circles.
- `generate`: text added after the end of a generated file counts as a hand edit; the override named for
  `extensions.antd.token` is the one that changes the token; no Node warning about a package without `"type"`.

## 0.2.0 (2026-12-15)

- antd in dark mode: text on surfaces that stay dark (dark Menu, Tooltip, Avatar, Layout trigger, Image and Upload
  masks, Spin) is white again; Badge, Dropdown danger items and danger buttons use danger's foreground.
- antd: status tints (`colorSuccessBg` …), hovers and actives follow the theme like Tailwind's; links follow
  `primary`; placeholders and descriptions use `mutedForeground`; the Segmented track is visible.
- antd: `extensions.antd.token` and a nested `ConfigProvider` win over tw-fuse's tokens; `generate` warns when
  `extensions` sets a token tw-fuse owns.
- antd + `ssr: 'next'`: dark component variables are prebuilt (no light flash in tables, segmented controls,
  buttons); only the token variables antd reads are written; `extensions` reach the prebuilt CSS.
- antd and Mantine providers re-render only when the colours change.
- `defaultMode` in the config (`'light'` for a light-only app); `ModeScript` takes `nonce`; the mode follows other
  tabs; transitions are off during a switch.
- `useToken()` is stable per mode; one observer serves every hook.
- Theme: `palettes` by name, one `'#hex'` colour gives 11 steps, coloured text is readable on its own tint (the
  default danger is now red-700 in light mode).
- Token file: one `radius` value, a step group no alias points at is a colour, paths in messages are the file's,
  the JSON schema matches what is read.
- `generate`: warnings for unknown keys, the WCAG line comes from the final colours, a note when your palette's
  fill is not its 500, a warning when it replaces a hand edit, `--check`, exit 1 while the library is missing.
- `init` in a Next.js app prints the `ModeScript` step and names the template CSS that overrides tw-fuse.
- `dark:` follows `<html>` only; Tailwind's default transition follows the library.

## 0.1.0 (2026-12-15)

First release, from GitHub Releases (not on npm yet).

- `npx tw-fuse init`: checks that Tailwind v4 is set up, asks for the library and the primary colour, writes
  `tw-fuse.config.ts`, installs the library, generates the three files and points your CSS entry at
  `tw-fuse.css`. Next.js App Router apps get `ssr: 'next'`.
- `tw-fuse generate [--watch]`: `tw-fuse.css`, `theme.ts`, `provider.tsx` in `tw-fuse/` (or `outDir`).
- Libraries: antd 6, MUI 9, Mantine 9, Chakra UI 3, each with a Next.js App Router entry.
- Theme: Tailwind palettes or your own 11 steps, steps picked for WCAG 2.2 contrast in light and dark, or a DTCG
  token file.
- `tw-fuse/react`: `useTheme`, `useToken`, `setMode`; `tw-fuse/next`: `ModeScript`.
