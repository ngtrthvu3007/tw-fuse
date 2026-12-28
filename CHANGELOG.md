# Changelog

## 0.4.3 (2026-12-28)

Run `npx tw-fuse generate` after updating.

### Changed: look at these in your app

- antd and Chakra UI: the hover and stronger tints (antd's `*BgHover`, Chakra's `emphasized`) are now mixed from
  `subtle` and the colour, so the default ones move a little.
- Dark mode, all libraries: `subtle` of a gray or grayish colour is now lighter than the surface. It was nearly black.

### Fixed

- antd and Chakra UI: the hover and stronger tints ignored an overridden `subtle`
  ([#12](https://github.com/ngtrthvu3007/tw-fuse/issues/12)).
- antd in dark mode: a `filled` danger Button had no visible hover or pressed background.
- `generate` warns when `muted` or a `subtle` does not show on the surface, for example after overriding `surface`.

## 0.4.2 (2026-12-25)

Run `npx tw-fuse generate` after updating: antd in dark mode needs the new `tw-fuse.css`.

### Changed: look at these in your app

- MUI: until hydration is done, `useColorScheme().mode` is `'light'`, as on the server. It was `undefined`.

### Fixed

- Next.js: antd and Mantine in dark mode, and MUI in both modes, could mount the whole page again right after hydration.
  Text typed early, focus and component state were lost.
- antd: with reduced motion on, the whole page was mounted again right after hydration, and also when the setting changed
  while the page was open. Text typed early, focus and component state were lost
  ([#6](https://github.com/ngtrthvu3007/tw-fuse/issues/6)). `theme.useToken().token.motion` is now `undefined` instead
  of `true` while motion is on.

## 0.4.1 (2026-12-20)

### Added

- Four skills for coding agents in `skills/`: setup, theme, switching library, writing UI.
- The docs ship in the package (`node_modules/tw-fuse/docs/`), so they match the installed version.
- `tw-fuse/package.json` can be imported (it is in `exports`).
- A docs site: https://ngtrthvu3007.github.io/tw-fuse/ (VitePress, deployed on each release).
- README and `docs/libraries.md` show each library changing with the theme (GIFs in `docs/media/`).

### Changed

- README: the licence badge no longer depends on npm.

## 0.4.0 (2026-12-20)

The first version on npm: `npm i tw-fuse`. Run `npx tw-fuse generate` after updating.

### Changed: look at these in your app

- The default `gray` is `stone`: Tailwind's `gray` leans navy in dark mode. `gray: 'gray'` keeps the old one.
- Bare `rounded` follows `radius`, like `rounded-md`. It was Tailwind's 4px.
- Under `prefers-reduced-motion`, Tailwind's default transition and the libraries' transition components stop.
- Mantine: Tailwind's default transition runs at Mantine's 250ms `ease`. It stayed at Tailwind's 150ms, although 0.2.0
  said it followed every library.
- antd: Progress, the processing Tag and Badge follow `primary`, also with an `info` colour. Alert, message and
  notification keep `info`.
- antd: buttons are flat. `extensions.antd.components.Button` brings the shadow back.
- Mantine: Badge, Chip and ThemeIcon default to `variant: 'filled'`.
- `extensions` takes only the key of the library in use. Another library's key is a type error in `tw-fuse.config.ts`,
  and `generate` refuses it instead of writing files that fail `tsc`. So is another library's theme moved under the new
  key (`MuiButton` under `mantine`), even before the new library is installed.
- MUI 9.1+.
- Disabled controls look a little stronger: their text reads at 3:1 in every library, light and dark (it was 1.9:1 to
  2.7:1). `disabledForeground` is the palest gray that reaches 3:1 on `muted` and the page. Chakra's disabled controls
  take it instead of being dimmed by opacity; faded menu items, inputs and pages in MUI, Mantine and antd stay above it.

### Added

- `theme.motion: { duration, easing }`: one speed for Tailwind's transitions and the library's. Token files take a
  `motion` group.
- `breakpoints: 'library'`: Tailwind's `sm:`, `md:` … switch at the library's widths, under its names.
- `useToken()` gives `motion` and `breakpoints`: the transition and the widths the CSS uses, for JavaScript.
  `motion.duration` stays as set under reduced motion; `cssVar.motion.duration` drops to 0 with the CSS.
- `init` picks the library, the CSS entry and the primary colour with the arrow keys. The primary can be your own hex;
  `--primary` takes one too.
- `generate` and `init` print sections, a table of the colours picked for light and dark, one warning per line with its
  file (and line, where known), and numbered next steps.
- `init` adds `FuseProvider` to the app root (Vite's `src/main.tsx`; in Next.js `app/layout.tsx`, with `ModeScript`,
  `suppressHydrationWarning` and, for antd under `cacheComponents`, the request-time wrapper) and removes
  create-next-app's template CSS, moving its font to `theme.font`. It asks first; `--yes` does it. It prints one list of
  what it did, and the next steps stand out in a terminal with colour.

### Fixed

- Mantine: a checked Chip was unreadable in dark mode (2.97:1, now 5.24:1). So were Badge and ThemeIcon without a
  variant, and the option reached with the arrow keys in Select-type inputs and Cascader.
- MUI: `useColorScheme().setMode` changed the page but not tw-fuse's stored mode, so a reload undid it.
- Next.js with antd and `cacheComponents`: a stored dark mode could flash white during hydration.
- `generate` named a palette made from a hex "primary primary"; it now says "your colour #…".
- Mantine: `Progress.Label` was hard to read on a fill in dark mode. It is now black or white, whichever the fill needs.
- Chakra: toasts and their buttons show keyboard focus, and so does the item reached with the arrow keys in a Menu or a
  Select.
- antd: keyboard focus shows inside a primary Tour.
- Windows: `init` and `generate` print paths with forward slashes.

## 0.3.0 beta (2026-12-17)

Run `npx tw-fuse generate` after updating. Nearly every component of the four libraries is now checked in light and
dark, under the pointer, with keyboard focus and with several themes; most of the list below comes from that.

### Changed: look at these in your app

- Chakra: Alert, Toast and invalid states use the theme's colours. `colorPalette="red"` is `danger`; `green`, `orange` and
  `blue` are `success`, `warning` and `info` when the theme has them.
- Chakra: styles under `_light` apply, yours included: `<html>` now gets a `light` class in light mode.
- antd: without an `info` colour, Progress, the processing Tag and Badge follow `primary` instead of antd's blue.
- MUI: dialogs, menus and other raised surfaces keep the surface colour in dark mode, without the white overlay.
- Mantine: `color="gray"` and Mantine's neutrals follow the theme's `gray`. Chakra's neutrals do too.
- antd, Mantine and Chakra: a Switch that is off has a darker track; a large `radius` no longer turns checkboxes into
  circles.

### Added

- `generate` warns when `extensions` sets something tw-fuse already sets, for MUI, Mantine and Chakra as for antd, and
  names the `override` to use.
- `init` writes `success`, `warning` and `info` colours: the libraries' own can be hard to read.
- Next.js with `cacheComponents` and antd: `init` and `generate` print how to render the provider at request time, which
  keeps the server HTML complete.
- Tested in Firefox and WebKit as well as Chromium.
- MUI, Mantine and Chakra: your own component settings win over the looks tw-fuse gives a component, also when a
  `styleOverrides` slot is a function.
- Mantine accepts a palette that is only readable at step 950.

### Fixed

- `generate` after a switch to antd with `ssr: 'next'` installs antd before it needs it, instead of failing with "Cannot
  find module 'antd'".
- antd: readable text in the selected and danger items of a dark Menu (the first was broken by 0.2.0), a Switch that is
  off, a Progress bar, Descriptions labels, and hovered or pressed danger and primary buttons.
- MUI: readable default Avatar and selected ToggleButton; focus shows on the Slider, and on buttons in an AppBar, a
  filled Alert or a Snackbar.
- Mantine: readable danger buttons and Menu items, `white` variant, gray badges, Notification text, Switch labels and
  coloured SegmentedControls; focus shows on PasswordInput, MultiSelect, TagsInput and PillsInput; the tick of an
  outlined Checkbox shows in light mode; the default Avatar has a visible fill.
- Chakra: every field, checkbox and radio has an outline that stands out; the chosen segment and the tick of a finished
  step show; focus shows on gray buttons, RadioCard, Slider and the close button of a Tag.
- Token file: `primary`, `danger` and `gray` written as 11 steps stay the role's own when another colour points at them
  (they fell back to Tailwind's blue, red and gray without a word).
- `generate --check` passes on files checked out with CRLF (Windows). `--check` with `--watch` is refused: it wrote the
  files.
- `generate`: text added after the end of a generated file counts as a hand edit; warnings about `extensions.antd.token`
  name the override that changes the token; no note about step 500 where an override already forces it; no Node warning
  about a package without `"type"`.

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
