// Mantine's CSS is in tw-fuse.css, after the layer statement, whatever the app's import order
import { useEffect, useLayoutEffect, useMemo, type ReactNode } from 'react'
import {
  MantineProvider,
  Modal,
  Popover,
  Select,
  Tooltip,
  colorsTuple,
  createTheme,
  defaultVariantColorsResolver,
  mergeThemeOverrides,
  type CSSVariablesResolver,
  type MantineProviderProps,
  type MantineThemeOverride,
  type VariantColorsResolver,
} from '@mantine/core'

import { TokenProvider, readMode } from '../../runtime/index.ts'
import { useProviderMode } from '../../runtime/provider-mode.ts'
import type { Mode, Tokens } from '../../types.ts'
import type { MantineTheme } from './shape.ts'
import { filledText, filledTextVars, tokenName, variantVars } from './variant-vars.ts'

export type { MantineTheme } from './shape.ts'
export type FuseOptions = Omit<
  MantineProviderProps,
  'theme' | 'forceColorScheme' | 'cssVariablesResolver' | 'children'
> & { theme?: MantineThemeOverride }

// Mantine's text, borders and dark surfaces come from its palettes: these follow data-mode
const roles = {
  '--mantine-color-body': 'var(--fuse-surface)',
  '--mantine-color-text': 'var(--fuse-foreground)',
  '--mantine-color-dimmed': 'var(--fuse-muted-foreground)',
  '--mantine-color-placeholder': 'var(--fuse-muted-foreground)',
  '--mantine-color-default': 'var(--fuse-surface)',
  '--mantine-color-default-hover': 'var(--fuse-muted)',
  '--mantine-color-default-color': 'var(--fuse-foreground)',
  '--mantine-color-default-border': 'var(--fuse-input)',
  '--mantine-color-error': 'var(--fuse-danger)',
  '--mantine-color-disabled': 'var(--fuse-muted)',
  '--mantine-color-disabled-color': 'var(--fuse-disabled-foreground)',
  '--mantine-color-disabled-border': 'var(--fuse-border)',
}

const tokenVariables = (colors: string[]): CSSVariablesResolver => {
  const variables = { ...roles, ...variantVars(colors) }
  return () => ({ variables: {}, light: variables, dark: variables })
}

const filledResolver =
  (textOn: ReturnType<typeof filledText>): VariantColorsResolver =>
  given => {
    const text = textOn(given.color)
    const input = text && given.color ? { ...given, color: tokenName(given.color) } : given
    const colors = defaultVariantColorsResolver(input)
    if (text && input.variant === 'white') {
      // white in both modes: a dark step, not the token, which is light in dark mode
      return { ...colors, color: `var(--mantine-color-${input.color}-8)` }
    }

    return text && input.variant === 'filled' ? { ...colors, color: text } : colors
  }

function buildTheme(
  theme: MantineTheme,
  extensions: MantineThemeOverride | undefined,
  userTheme: MantineThemeOverride | undefined,
) {
  const zIndex = theme.zIndex
  const textOn = filledText(Object.keys(theme.colors), theme.primaryColor)
  const ours = createTheme({
    colors: Object.fromEntries(
      Object.entries(theme.colors).map(([name, shades]) => [name, colorsTuple(shades)]),
    ),
    primaryColor: theme.primaryColor,
    primaryShade: theme.primaryShade as MantineThemeOverride['primaryShade'],
    radius: theme.radius,
    defaultRadius: theme.defaultRadius,
    fontFamily: theme.fontFamily,
    autoContrast: true,
    variantColorResolver: filledResolver(textOn),
    components: {
      Modal: Modal.extend({ defaultProps: { zIndex: zIndex.modal } }),
      Select: Select.extend({ defaultProps: { comboboxProps: { zIndex: zIndex.popover } } }),
      Popover: Popover.extend({ defaultProps: { zIndex: zIndex.popover } }),
      Tooltip: Tooltip.extend({ defaultProps: { zIndex: zIndex.tooltip } }),
    },
  })
  const { Checkbox, ...filled } = filledTextVars(textOn)
  const square = { defaultProps: { radius: theme.checkboxRadius } }
  // without a colour or a variant these skip the variantColorResolver: white text on any fill
  const filledByDefault = { defaultProps: { variant: 'filled' } }
  // how components look: under the user's own component settings
  const defaults = {
    components: {
      ...filled,
      Badge: filledByDefault,
      Chip: filledByDefault,
      ThemeIcon: filledByDefault,
      Checkbox: { ...Checkbox, ...square },
      CheckboxIndicator: square,
    },
  } as MantineThemeOverride
  return mergeThemeOverrides(defaults, theme.defaults, userTheme ?? {}, extensions ?? {}, ours)
}

// Mantine writes the mode it renders with, which is the server's light while hydrating
const keepPageMode = () =>
  document.documentElement.setAttribute('data-mantine-color-scheme', readMode())

export function FuseProvider({
  theme,
  extensions,
  tokens,
  options,
  children,
}: {
  theme: MantineTheme
  extensions?: MantineThemeOverride
  tokens: Record<Mode, Tokens>
  layers?: string
  options?: FuseOptions
  children: ReactNode
}) {
  const resolvedMode = useProviderMode()
  const cssVariablesResolver = useMemo(
    () => tokenVariables(Object.keys(theme.colors)),
    [theme.colors],
  )
  const mantineTheme = useMemo(
    () => buildTheme(theme, extensions, options?.theme),
    [theme, extensions, options?.theme],
  )

  // after Mantine's own effects, which run first: its layout effect, and the one that follows the mode
  useLayoutEffect(keepPageMode, [resolvedMode])
  useEffect(keepPageMode, [resolvedMode])

  // the same element while the mode is: each render of MantineProvider makes a new context value, and one
  // right after hydration remounts the page (see useProviderMode)
  return useMemo(
    () => (
      <MantineProvider
        {...options}
        theme={mantineTheme}
        forceColorScheme={resolvedMode}
        cssVariablesResolver={cssVariablesResolver}
      >
        <TokenProvider tokens={tokens}>{children}</TokenProvider>
      </MantineProvider>
    ),
    [options, mantineTheme, resolvedMode, cssVariablesResolver, tokens, children],
  )
}
