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

When `extensions` sets something tw-fuse already sets from the theme, `generate` warns and names the `override` that
changes the library and Tailwind together. Your settings for single components always win. For the theme's values:

| Library              | Your value                                                               |
| -------------------- | ------------------------------------------------------------------------ |
| antd                 | wins in antd; Tailwind's classes keep the theme's                        |
| MUI, Mantine, Chakra | is ignored (MUI takes a `palette` outside `colorSchemes`, in light only) |

## antd

- `Modal.confirm()`, `message.success()` and the other static methods render outside the React tree and miss the theme.
  Use `App.useApp()`.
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

- Don't nest a second provider of the library inside `FuseProvider`: it replaces tw-fuse's fixes.
- **MUI:** `secondary` keeps MUI's purple: set it in `extensions.mui.colorSchemes`. In dark mode raised surfaces keep the
  surface colour, without MUI's white overlay.
- **Mantine:** your colour names are Mantine colours: `<Button color="danger">`, and `danger.6` means the
  same. `hidden-from` and `visible-from` sit outside every layer.
- **Chakra:** your colour names are palettes: `colorPalette="danger"`. Alert, Toast and invalid states ask for Chakra's
  own palettes, so tw-fuse fills `red` with `danger`, and `green`, `orange` and `blue` with `success`, `warning` and
  `info` when the theme has them.

## Layer order

By default plain utilities beat library styles. `layers` changes that; `'library'` stands for the library's own layer.
With `layers: ['theme', 'base', 'components', 'utilities', 'library']` the library beats utilities, and only `!` wins.
This affects the whole app, without any message: `w-full` on an antd InputNumber stops working. A library before `base`
is refused, because Tailwind's preflight would wipe it.

## Limits

**Each library keeps its own** font size and breakpoints (antd 14px text and `lg` at 992px, Tailwind 16px and 1024px),
control heights, look of secondary buttons, and the element `className` lands on (a wrapper for MUI and Mantine inputs).

**Known to be hard to read:**

- text in Mantine's `Progress.Label` on a fill, in dark mode: Mantine picks it in JS, from light mode;
- the next button of antd's Tour with `type="primary"`, in dark mode;
- text in antd's `Layout.Header` and `Layout.Sider`, in light mode, as in plain antd: set its colour yourself.

**No message when:**

- a class names a colour that left the theme (`bg-success` after removing `success`): Tailwind drops it;
- a checkbox ignores a large `radius`: its corner stays at 4px or less, or it would look like a radio.

**Not tested yet:** Windows, a strict Content-Security-Policy, and apps that also use `next-themes` (both set the class
on `<html>`, so use one).
