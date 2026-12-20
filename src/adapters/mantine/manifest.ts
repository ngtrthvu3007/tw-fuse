import type { Adapter } from '../contract.ts'
import { components, topKeys } from '../marks.ts'
import { ownedWarnings } from '../owned.ts'
import type { MantineTheme } from './shape.ts'
import { translateMantine } from './translate.ts'

const BRIDGE_CSS = `/* Mantine's component CSS picks palette steps itself. Each rule points one at the tw-fuse variables and beats
   Mantine's selector by specificity (a repeated class): import order is not enough. */
@layer mantine {
  /* page background: Mantine's body rule is (0,0,1) */
  html body {
    background-color: var(--fuse-background);
  }
  /* input background in every state, focus and error included; Mantine's rule is (0,3,0) */
  [data-mantine-color-scheme] .mantine-Input-input.mantine-Input-input[data-variant='default'] {
    --input-bg: var(--fuse-surface);
  }
  /* input border at rest only: focus (of the field inside, too) and error keep Mantine's */
  [data-mantine-color-scheme] .mantine-Input-input.mantine-Input-input[data-variant='default']:not([data-error]):not(:focus-within) {
    --input-bd: var(--fuse-input);
  }
  /* checkbox and radio outline at rest; Mantine's rules are (0,1,0) */
  .mantine-Checkbox-input.mantine-Checkbox-input:not(:checked, :disabled, [data-error], [data-indeterminate]),
  .mantine-Radio-radio.mantine-Radio-radio:not(:checked, :disabled, [data-error]),
  .mantine-CheckboxIndicator-indicator.mantine-CheckboxIndicator-indicator:not([data-checked], [data-disabled]),
  .mantine-RadioIndicator-indicator.mantine-RadioIndicator-indicator:not([data-checked], [data-disabled]) {
    border-color: var(--fuse-input);
  }
  /* switch track when off, and the text on a filled track or segment */
  .mantine-Switch-track.mantine-Switch-track {
    --switch-bg: var(--fuse-input);
    --switch-text-color: var(--mantine-color-white);
  }
  .mantine-Switch-input:checked + .mantine-Switch-track.mantine-Switch-track {
    --switch-bg: var(--switch-color);
    --switch-text-color: var(--fuse-on-color, var(--mantine-color-white));
  }
  .mantine-Switch-input:disabled + .mantine-Switch-track.mantine-Switch-track {
    --switch-bg: var(--switch-disabled-color);
    --switch-text-color: var(--mantine-color-disabled-color);
  }
  .mantine-SegmentedControl-label.mantine-SegmentedControl-label[data-active] {
    color: var(--fuse-on-color, var(--sc-label-color, var(--fuse-foreground)));
  }
  /* disabled text at 3:1, not faded by 0.4 to 0.6 */
  .mantine-Menu-item[data-disabled],
  .mantine-Input-input.mantine-Input-input:disabled,
  .mantine-Accordion-control:disabled,
  .mantine-NavLink-root[data-disabled],
  .mantine-Pagination-control:disabled {
    opacity: 1;
    color: var(--mantine-color-disabled-color);
    --pagination-active-bg: var(--mantine-color-disabled);
  }
  /* an option reached with the arrow keys: text on the primary fill; Mantine's rules are (0,1,0) */
  [data-combobox-option][data-combobox-selected],
  [data-combobox-selected] .mantine-TreeSelect-expandIcon,
  .mantine-Cascader-columnOption[data-active] {
    color: var(--fuse-primary-foreground);
  }
  /* Progress.Label, which Mantine picks in JS from light mode: black or white (both 4.58:1 at L 49.4) */
  .mantine-Progress-label.mantine-Progress-label {
    color: lab(from var(--progress-section-color) clamp(0, (49.4 - l) * 1000, 100) 0 0);
  }
  /* table lines; Mantine's rule is (0,1,0) */
  .mantine-Table-table.mantine-Table-table {
    --table-border-color: var(--fuse-border);
  }
  /* keyboard focus ring; Mantine's rule is (0,2,0) */
  .mantine-focus-auto.mantine-focus-auto:focus-visible {
    outline: var(--fuse-focus-width) solid var(--fuse-ring);
    outline-offset: var(--fuse-focus-offset);
  }
  /* on a filled alert the ring colour can be the ground itself */
  .mantine-Alert-closeButton.mantine-focus-auto.mantine-focus-auto:focus-visible {
    outline-color: currentColor;
  }
}
`

/** top-level keys only Mantine's theme has */
export const MANTINE_KEYS = ['primaryColor', 'primaryShade', 'autoContrast'] as const
// what a Mantine component takes in theme.components, and no other library's does
const MANTINE_OPTIONS = ['styles', 'classNames', 'vars']

export const mantineAdapter: Adapter<MantineTheme> = {
  name: 'mantine',
  layer: 'mantine',
  packages: { '@mantine/core': '^9', '@mantine/hooks': '^9' },
  translate: translateMantine,
  coverage: {
    background: 'mapped',
    foreground: 'mapped',
    surface: 'mapped',
    muted: 'mapped',
    mutedForeground: 'mapped',
    border: 'mapped',
    input: 'mapped',
    ring: 'mapped',
    disabledForeground: 'mapped',
    'primary.*': 'mapped',
    'danger.*': 'mapped',
    radius: 'mapped',
    font: 'mapped',
    focus: 'mapped',
    'z.modal': 'mapped',
    'z.popover': 'mapped',
    'z.tooltip': 'mapped',
    motion: 'mapped',
    'z.sticky': 'unsupported',
    'z.toast': 'unsupported',
    spacing: 'unsupported',
  },
  types: {
    imports:
      "import type { MantineThemeOverride } from '@mantine/core'\n" +
      "import type { MantineTheme } from 'tw-fuse/mantine'",
    theme: 'MantineTheme',
    extensions: 'MantineThemeOverride',
  },
  runtimeEntry: { default: 'tw-fuse/mantine', next: 'tw-fuse/mantine/next' },
  css: { import: '@mantine/core/styles.layer.css', bridge: BRIDGE_CSS },
  check: (tokens, extensions) =>
    ownedWarnings(tokens, extensions, {
      library: 'mantine',
      build: translateMantine,
      outcome: 'yours is ignored',
    }),
  modeAttributes: ['data-mantine-color-scheme'],
  // Transition's defaults
  motion: { duration: 250, easing: 'ease' },
  breakpoints: { xs: 576, sm: 768, md: 992, lg: 1200, xl: 1408 },
  themeMarks: {
    find: extensions => [
      ...topKeys(extensions, MANTINE_KEYS),
      ...components(extensions, (_, options) => MANTINE_OPTIONS.some(key => key in options)),
    ],
    shape: 'components.Button with styles, classNames or defaultProps',
  },
}
