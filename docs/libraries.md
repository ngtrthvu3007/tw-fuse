# Library settings and limits

Data goes in `extensions`, and your own `tsc` checks it. What needs code (functions, locales, provider props) goes in
`<FuseProvider options={…}>`.

```ts
export default {
  library: 'antd',
  extensions: {
    antd: { token: { controlHeight: 36 }, components: { Button: { fontWeight: 600 } } },
  },
} satisfies Config
```

- `extensions` takes only the key of the library in use, typed by the library's own theme options: antd `ThemeConfig`,
  MUI `ThemeOptions`, Mantine `MantineThemeOverride`, Chakra `SystemConfig`.
- After a change of `library`, the old key is a type error in `tw-fuse.config.ts`, and `generate` refuses to write
  until you move what still applies and delete it.
- Another library's theme under the new key is refused too, before the new library is installed: `MuiButton` or
  `styleOverrides` under `mantine`, `token` under `mui`, `globalCss` under `antd`. The editor says what is wrong, and
  `generate` names the path and the shape the library in use takes.
- The types come from the library's own package. With `skipLibCheck: false`, a project that has not installed all four
  libraries sees errors inside tw-fuse's `.d.ts`. The Vite and Next.js templates set `skipLibCheck: true`.

When `extensions` sets something tw-fuse already sets from the theme, `generate` warns and names the `override` that
changes the library and Tailwind together. Your settings for single components always win. For the theme's values:

| Library              | Your value                                                               |
| -------------------- | ------------------------------------------------------------------------ |
| antd                 | wins in antd; Tailwind's classes keep the theme's                        |
| MUI, Mantine, Chakra | is ignored (MUI takes a `palette` outside `colorSchemes`, in light only) |

## antd

![antd: the primary colour, the radius and the mode change; Tailwind and antd follow](media/antd.gif)

- Base text is 14px, Tailwind's 16px. For 16px: `extensions.antd.token.fontSize: 16`.
- `Modal.confirm()`, `message.success()` and the other static methods render outside the React tree and miss the theme.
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

- Buttons are flat, like the other libraries. For antd's shadow:
  `extensions.antd.components.Button: { defaultShadow, primaryShadow, dangerShadow }`.
- `Progress`, the processing `Tag` and the processing `Badge` use `primary`, even when the theme has `info`. `Alert`,
  `message` and `notification` still use `info`.
- A nested `ConfigProvider` wins in its subtree for the tokens it sets and what antd derives from them. With another
  `colorPrimary`, also set `colorTextLightSolid`, the text on the fill. For a dark section in a light app, give it
  `inherit: false`.
- The focus ring of buttons is always the theme's `ring`: change it with `override`, not with `colorPrimaryBorder`.
- `.anticon` sits outside every cascade layer, so `text-danger` on an icon does nothing: put it on a wrapping `<span>`.
- With `ssr: 'next'`, `tw-fuse.css` also carries antd's variables (about 6 KB gzip). They come from the config: run
  `generate` after a change to `extensions`. An `algorithm` passed in `options` does not reach them.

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

## MUI, Mantine and Chakra

Don't nest a second provider of the library inside `FuseProvider`: it replaces tw-fuse's fixes.

### MUI

![MUI: the primary colour, the radius and the mode change; Tailwind and MUI follow](media/mui.gif)

- `secondary` keeps MUI's purple: set it in `extensions.mui.colorSchemes`. In dark mode raised surfaces keep the
  surface colour, without MUI's white overlay.
- MUI's `useColorScheme().setMode` and tw-fuse's `setMode` do the same thing: the mode is stored, shown, and kept on
  reload. Two limits: `useColorScheme().mode` is never `'system'`, and calling MUI's `setMode` with the mode already on
  screen changes nothing while tw-fuse is on `system`.
- `useMediaQuery('(prefers-color-scheme: dark)')` reads the OS, not the app: use tw-fuse's `useTheme().resolvedMode`
  or MUI's `useColorScheme().mode`.
- With CSS variables, MUI's `useTheme().palette` stays on the light scheme: `palette.mode` is `'light'` and
  `palette.primary.main` the light colour in dark mode. Use `theme.vars.palette.primary.main` or `useToken()`.
- `useMediaQuery` and `useColorScheme` give server defaults until hydration, so layout that depends on them flashes
  once. Prefer `md:` and `dark:` classes. `theme.breakpoints.up('md')` matches Tailwind's `md:` only with
  `breakpoints: 'library'`.

### Mantine

![Mantine: the primary colour, the radius and the mode change; Tailwind and Mantine follow](media/mantine.gif)

- Your colour names are Mantine colours: `<Button color="danger">`, and `danger.6` means the same.
- `Badge`, `Chip` and `ThemeIcon` default to `variant: 'filled'`, so their text on the fill is readable. Options
  reached with the arrow keys show the primary foreground on the primary fill.
- tw-fuse sets the colour scheme: `useMantineColorScheme().colorScheme` is never `'auto'`, and `setColorScheme` does
  nothing. Change the mode with tw-fuse's `setMode`.
- Mantine's breakpoint names sit one step off Tailwind's: Mantine's `sm` is 768px, Tailwind's `md`.
- `hidden-from` and `visible-from` sit outside every layer.

### Chakra

![Chakra UI: the primary colour, the radius and the mode change; Tailwind and Chakra UI follow](media/chakra.gif)

- Your colour names are palettes: `colorPalette="danger"`. Alert, Toast and invalid states ask for Chakra's own
  palettes, so tw-fuse fills `red` with `danger`, and `green`, `orange` and `blue` with `success`, `warning` and `info`
  when the theme has them.
- `useChakraContext().token()` returns `var(--chakra-…)` strings. A canvas needs a real colour: `useToken().color`.
- Chakra ignores the OS setting for reduced motion: tw-fuse sets Chakra's durations to 0s then.
- Disabled controls are not dimmed by opacity: their text is `fg.disabled` (`disabledForeground`), and a disabled
  Button of any variant lies on `bg.muted`.
- The indicators of `Tabs` and `SegmentGroup` carry a shadow. To drop it (Chakra's type asks for `slots`; an empty
  list keeps Chakra's):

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

By default plain utilities beat library styles. `layers` changes that; `'library'` stands for the library's own layer.
With `layers: ['theme', 'base', 'components', 'utilities', 'library']` the library beats utilities, and only `!` wins.
This affects the whole app: `w-full` on an antd InputNumber stops working. Nothing fails; `generate` only prints a
note under Layers. A library before `base`
is refused, because Tailwind's preflight would wipe it.

## Limits

**Each library keeps its own** font size, control heights, look of secondary buttons, and the element `className` lands
on (a wrapper for MUI and Mantine inputs). Breakpoints too, unless you set
[`breakpoints: 'library'`](theme.md#breakpoints).

**Known to be hard to read or to see:**

- the next button of antd's Tour with `type="primary"`, in dark mode;
- text in antd's `Layout.Header` and `Layout.Sider`, in light mode, as in plain antd: set its colour yourself;
- no focus ring in antd's Carousel, Calendar and TimePicker columns: antd draws none;
- no outline on MUI's rows-per-page select in a Table, on Mantine's `filled` and `unstyled` TextInput, and on
  Chakra's `subtle` Select;
- Mantine's NavLink description and Blockquote cite, dimmed by Mantine to 4.1–4.4:1;
- Chakra's `raised` Switch, a pale track under a solid thumb, and its ColorPicker area, a white focus ring on the
  colours it picks from.

**No message when:**

- a class names a colour that left the theme (`bg-success` after removing `success`): Tailwind drops it;
- a checkbox ignores a large `radius`: its corner stays at 4px or less, or it would look like a radio.

**Not tested yet:** a real app on Windows (the tests run on Windows), a strict Content-Security-Policy, and apps that
also use `next-themes` (both set the class on `<html>`, so use one).
