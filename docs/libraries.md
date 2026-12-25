---
description: "What antd, MUI, Mantine and Chakra UI each take from your tw-fuse theme, their library-only settings (extensions), and the known limits."
---

# Libraries

What each library follows from your theme, its own settings, and the known limits.

## Library-only settings (extensions)

Put plain data for your library in `extensions`. Your own `tsc` checks it. Anything that needs code (functions,
locales, provider props) goes in `<FuseProvider options={…}>` instead.

```ts
export default {
  library: 'antd',
  extensions: {
    antd: { token: { controlHeight: 36 }, components: { Button: { fontWeight: 600 } } },
  },
} satisfies Config
```

`extensions` takes one key: the library you use. Its type is that library's own theme options.

| Library   | Key       | Type                   |
| --------- | --------- | ---------------------- |
| antd      | `antd`    | `ThemeConfig`          |
| MUI       | `mui`     | `ThemeOptions`         |
| Mantine   | `mantine` | `MantineThemeOverride` |
| Chakra UI | `chakra`  | `SystemConfig`         |

- **Switched `library`?** The old key becomes a type error in `tw-fuse.config.ts`. `generate` won't write until you
  move what still applies and delete the old key.
- **Another library's theme under your key is refused**, even before the new library is installed. For example
  `MuiButton` or `styleOverrides` under `mantine`, `token` under `mui`, `globalCss` under `antd`. Your editor flags it,
  and `generate` names the path and the shape your library expects.
- **The types come from the library's own package.** With `skipLibCheck: false`, you get errors inside tw-fuse's
  `.d.ts` unless all four libraries are installed. The Vite and Next.js templates set `skipLibCheck: true`.

If `extensions` sets something tw-fuse already sets from the theme, `generate` warns you and names the `override` that
changes the library and Tailwind together. Settings for a single component always win. For the theme's values:

| Library              | What happens to your value                                                                |
| -------------------- | ----------------------------------------------------------------------------------------- |
| antd                 | Wins in antd. Tailwind's classes keep the theme's value.                                  |
| MUI, Mantine, Chakra | Ignored. One exception: MUI takes a `palette` outside `colorSchemes`, in light mode only. |

## antd

![antd: the primary colour, the radius and the mode change; Tailwind and antd follow](media/antd.gif)

- Base text is 14px (Tailwind's is 16px). For 16px, set `extensions.antd.token.fontSize: 16`.
- Static methods like `Modal.confirm()` and `message.success()` render outside the React tree, so they miss the theme.
  Put antd's `<App>` inside `FuseProvider` and use `App.useApp()`:

  ```tsx
  import { App as AntdApp } from 'antd'

  <FuseProvider>
    <AntdApp>
      <App />
    </AntdApp>
  </FuseProvider>

  // in a component
  const { message } = AntdApp.useApp()
  ```

- Buttons are flat, like in the other libraries. To get antd's shadow back, set
  `extensions.antd.components.Button: { defaultShadow, primaryShadow, dangerShadow }`.
- `Progress`, the processing `Tag` and the processing `Badge` use `primary`, even if your theme has `info`. `Alert`,
  `message` and `notification` still use `info`.
- A nested `ConfigProvider` wins inside its subtree, for the tokens it sets and what antd derives from them. If it sets
  another `colorPrimary`, also set `colorTextLightSolid` (the text on the fill). For a dark section in a light app, give
  it `inherit: false`.
- The button focus ring is always the theme's `ring`. Change it with `override`, not with `colorPrimaryBorder`.
- `.anticon` sits outside every cascade layer, so `text-danger` on an icon does nothing. Put the class on a wrapping
  `<span>`.
- With `ssr: 'next'`, `tw-fuse.css` also carries antd's variables (about 6 KB gzip). They're built from the config, so
  run `generate` after you change `extensions`. An `algorithm` passed in `options` doesn't reach them.

<details>
<summary>tw-fuse names and antd tokens</summary>

| tw-fuse                                | antd                                                                                      |
| -------------------------------------- | ----------------------------------------------------------------------------------------- |
| `background`                           | `colorBgLayout`                                                                           |
| `surface`                              | `colorBgContainer`, `colorBgElevated`                                                     |
| `foreground`                           | `colorText`                                                                               |
| `mutedForeground`                      | `colorTextSecondary`, `colorTextTertiary`, `colorTextDescription`, `colorTextPlaceholder` |
| `input`                                | `colorBorder`                                                                             |
| `border`                               | `colorBorderSecondary`, `colorSplit`                                                      |
| `muted`                                | `colorBgContainerDisabled`                                                                |
| `disabledForeground`                   | `colorTextDisabled`                                                                       |
| `ring`                                 | `colorPrimaryBorder`                                                                      |
| `primary`                              | `colorPrimary*`, `colorLink*`, and `colorInfo*` without an `info` colour                  |
| `danger`, `success`, `warning`, `info` | `colorError*`, `colorSuccess*`, `colorWarning*`, `colorInfo*`                             |

</details>

## MUI

![MUI: the primary colour, the radius and the mode change; Tailwind and MUI follow](media/mui.gif)

- Don't nest a second MUI provider inside `FuseProvider`. It replaces tw-fuse's fixes.
- `secondary` stays MUI's purple. Set it in `extensions.mui.colorSchemes`.
- MUI's buttons are in capitals. For normal case, set
  `extensions.mui.typography: { button: { textTransform: 'none' } }`.
- In dark mode, raised surfaces keep the surface colour, without MUI's white overlay.
- MUI's `useColorScheme().setMode` and tw-fuse's `setMode` do the same thing: the mode is stored, shown and kept on
  reload. Two catches:
  - `useColorScheme().mode` is never `'system'`.
  - While tw-fuse is on `system`, calling MUI's `setMode` with the mode already on screen changes nothing.
- `useMediaQuery('(prefers-color-scheme: dark)')` reads the OS, not your app. Use tw-fuse's `useTheme().resolvedMode`
  or MUI's `useColorScheme().mode`.
- With CSS variables, MUI's `useTheme().palette` stays on the light scheme. In dark mode `palette.mode` is still
  `'light'` and `palette.primary.main` is still the light colour. Use `theme.vars.palette.primary.main` or
  `useToken()`.
- `useMediaQuery` and `useColorScheme` return server defaults until hydration, so layout that depends on them flashes
  once. Prefer `md:` and `dark:` classes.
- Server-rendered pages: a `TextField` with a `value` drops what was typed before hydration. MUI does this without
  tw-fuse too. Where that matters, use `defaultValue` and read the field with a ref or `FormData`.
- `theme.breakpoints.up('md')` matches Tailwind's `md:` only with
  [`breakpoints: 'library'`](theme.md#breakpoints).

## Mantine

![Mantine: the primary colour, the radius and the mode change; Tailwind and Mantine follow](media/mantine.gif)

- Don't nest a second Mantine provider inside `FuseProvider`. It replaces tw-fuse's fixes.
- Your colour names work as Mantine colours: `<Button color="danger">`. `danger.6` means the same.
- `Badge`, `Chip` and `ThemeIcon` default to `variant: 'filled'`, so the text on the fill stays readable.
- Options you reach with the arrow keys show the primary foreground on the primary fill.
- tw-fuse sets the colour scheme. `useMantineColorScheme().colorScheme` is never `'auto'`, and `setColorScheme` does
  nothing. Change the mode with tw-fuse's `setMode`.
- Mantine's breakpoint names are one step off Tailwind's. Mantine's `sm` is 768px, which is Tailwind's `md`.
- Server-rendered pages: a `TextInput` with a `value` drops what was typed before hydration. Mantine does this without
  tw-fuse too. Where that matters, use `defaultValue` and read the field with a ref or `FormData`.
- `hidden-from` and `visible-from` sit outside every layer.

## Chakra

![Chakra UI: the primary colour, the radius and the mode change; Tailwind and Chakra UI follow](media/chakra.gif)

- Don't nest a second Chakra UI provider inside `FuseProvider`. It replaces tw-fuse's fixes.
- Your colour names work as palettes: `colorPalette="danger"`.
- Alert, Toast and invalid states ask for Chakra's own palettes, so tw-fuse fills them in: `red` with `danger`, and
  `green`, `orange` and `blue` with `success`, `warning` and `info` when your theme has them.
- `useChakraContext().token()` returns `var(--chakra-…)` strings. A canvas needs a real colour, so use
  `useToken().color`.
- Chakra ignores the OS reduced-motion setting, so tw-fuse sets Chakra's durations to 0s when it's on.
- Disabled controls aren't dimmed with opacity. Their text is `fg.disabled` (`disabledForeground`), and a disabled
  Button of any variant sits on `bg.muted`.
- The `Tabs` and `SegmentGroup` indicators have a shadow. To remove it (Chakra's type requires `slots`; an empty list
  keeps Chakra's):

  ```ts
  extensions: {
    chakra: {
      theme: {
        slotRecipes: {
          tabs: { slots: [], base: { root: { '--tabs-indicator-shadow': 'none' } } },
          segmentGroup: { slots: [], base: { root: { '--segment-indicator-shadow': 'none' } } },
        },
      },
    },
  },
  ```

## Layer order

By default, plain utilities beat library styles. `layers` changes that. In it, `'library'` stands for the library's
own layer.

```ts
layers: ['theme', 'base', 'components', 'utilities', 'library']
```

With this order the library beats utilities, and only `!` wins over it. That affects the whole app: `w-full` on an antd
InputNumber stops working. `generate` still runs; it prints a note in its Layers section.

Putting the library before `base` is refused, because Tailwind's preflight would wipe it.

## Limits

**Each library keeps its own** font size, control heights, secondary-button look, and the element `className` lands on
(a wrapper for MUI and Mantine inputs). Breakpoints too, unless you set
[`breakpoints: 'library'`](theme.md#breakpoints).

**Hard to read or see:**

- antd Tour's next button with `type="primary"`, in dark mode.
- Text in antd's `Layout.Header` and `Layout.Sider` in light mode, same as plain antd. Set its colour yourself.
- No focus ring in antd's Carousel, Calendar and TimePicker columns. antd draws none.
- No outline on MUI's rows-per-page select in a Table, on Mantine's `filled` and `unstyled` TextInput, or on Chakra's
  `subtle` Select.
- Mantine's NavLink description and Blockquote cite, which Mantine dims to 4.1–4.4:1.
- Chakra's `raised` Switch (a pale track under a solid thumb) and its ColorPicker area (a white focus ring on the
  colours it picks from).

**No warning when:**

- A class names a colour you removed from the theme (`bg-success` after removing `success`). Tailwind drops it.
- A checkbox ignores a large `radius`. Its corner stays at 4px or less, or it would look like a radio.

**Not tested yet:**

- A real app on Windows (the tests do run on Windows).
- A strict Content-Security-Policy.
- Apps that also use `next-themes`. Both set the class on `<html>`, so use one.
