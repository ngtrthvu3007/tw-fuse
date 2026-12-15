import type { Adapter } from '../contract.ts'
import { MODES, STEPS, type DraftTokens, type Issue } from '../../types.ts'
import type { MantineTheme } from './shape.ts'
import { translateMantine } from './translate.ts'

const BRIDGE_CSS = `/* Mantine's component CSS picks palette steps itself (input border gray-4 / dark-4, input bg dark-6, table lines
   gray-3 / dark-4, body from --mantine-color-body). Each rule here points one of them at the tw-fuse variables and
   beats Mantine's own selector by specificity (repeated class / extra type selector): import order is not enough. */
@layer mantine {
  /* page background: Mantine's body rule is (0,0,1) */
  html body {
    background-color: var(--fuse-background);
  }
  /* input background in every state, focus and error included; Mantine's rule is (0,3,0) */
  [data-mantine-color-scheme] .mantine-Input-input.mantine-Input-input[data-variant='default'] {
    --input-bg: var(--fuse-surface);
  }
  /* input border at rest only: focus and error keep Mantine's */
  [data-mantine-color-scheme] .mantine-Input-input.mantine-Input-input[data-variant='default']:not([data-error]):not(:focus) {
    --input-bd: var(--fuse-input);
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
}
`

const LAST_STEP = STEPS.indexOf('900') // Mantine's colour tuples stop at 900

function validate(draft: DraftTokens): Issue[] {
  const issues: Issue[] = []
  for (const mode of MODES) {
    const step = draft.step[mode]?.primary
    if (step !== undefined && STEPS.indexOf(step) > LAST_STEP) {
      const message =
        `primary's DEFAULT is step ${step} in ${mode} mode; ` +
        "Mantine's palette stops at 900, so pick a darker scale or override primary"
      issues.push({ level: 'error', path: 'theme.primary', message })
    }
  }

  return issues
}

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
  validate,
  modeAttributes: ['data-mantine-color-scheme'],
}
