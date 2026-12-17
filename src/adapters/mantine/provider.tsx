// Mantine's CSS is not imported here: tw-fuse.css carries it after the layer statement, whatever
// the app's import order
import { useMemo, type ReactNode } from 'react'
import {
  Checkbox,
  CheckboxIndicator,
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

import { TokenProvider, useResolvedMode } from '../../runtime/index.ts'
import type { Mode, Tokens } from '../../types.ts'
import type { MantineTheme } from './shape.ts'
import { filledText, filledTextVars, variantVars } from './variant-vars.ts'

export type { MantineTheme } from './shape.ts'
export type FuseOptions = Omit<
  MantineProviderProps,
  'theme' | 'forceColorScheme' | 'cssVariablesResolver' | 'children'
> & { theme?: MantineThemeOverride }

// Mantine's text, borders and dark surfaces come from its palettes: point them at the token roles
// (they follow data-mode)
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

// The token roles plus every theme colour's filled / light / subtle / outline variables
const tokenVariables = (colors: string[]): CSSVariablesResolver => {
  const variables = { ...roles, ...variantVars(colors) }
  return () => ({ variables: {}, light: variables, dark: variables })
}

// Buttons, badges and the like: the token's foreground on a filled theme colour
const filledResolver =
  (textOn: ReturnType<typeof filledText>): VariantColorsResolver =>
  input => {
    const colors = defaultVariantColorsResolver(input)
    const text = textOn(input.color)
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
      Checkbox: Checkbox.extend({ defaultProps: { radius: theme.checkboxRadius } }),
      CheckboxIndicator: CheckboxIndicator.extend({
        defaultProps: { radius: theme.checkboxRadius },
      }),
      Modal: Modal.extend({ defaultProps: { zIndex: zIndex.modal } }),
      Select: Select.extend({ defaultProps: { comboboxProps: { zIndex: zIndex.popover } } }),
      Popover: Popover.extend({ defaultProps: { zIndex: zIndex.popover } }),
      Tooltip: Tooltip.extend({ defaultProps: { zIndex: zIndex.tooltip } }),
    },
  })
  // vars is one function per component: under the user's, so theirs is not lost
  const filled = { components: filledTextVars(textOn) } as MantineThemeOverride
  // the user's theme first, ours last
  return mergeThemeOverrides(filled, userTheme ?? {}, extensions ?? {}, ours)
}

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
  const resolvedMode = useResolvedMode()
  const { theme: userTheme, ...providerProps } = options ?? {}
  const cssVariablesResolver = useMemo(
    () => tokenVariables(Object.keys(theme.colors)),
    [theme.colors],
  )
  const mantineTheme = useMemo(
    () => buildTheme(theme, extensions, userTheme),
    [theme, extensions, userTheme],
  )

  return (
    <MantineProvider
      {...providerProps}
      theme={mantineTheme}
      forceColorScheme={resolvedMode}
      cssVariablesResolver={cssVariablesResolver}
    >
      <TokenProvider tokens={tokens}>{children}</TokenProvider>
    </MantineProvider>
  )
}
