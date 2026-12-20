import type { Adapter } from '../contract.ts'
import { topKeys } from '../marks.ts'
import { antdSsrCss } from './ssr.ts'
import { checkAntdExtensions, translateAntd } from './translate.ts'

// antd rings a button in colorPrimaryBorder, the ground of a pressed button: the ring is put back here,
// by the variant class (prefixCls can rename .ant-btn), repeated for specificity
const BEATS_ANTD = 4
const BRIDGE_CSS = `@layer antd {
  ${"[class*='-btn-variant-']".repeat(BEATS_ANTD)}:focus-visible { outline-color: var(--fuse-ring); }
  /* a primary tour is filled with the ring's own colour */
  [class*='-tour-primary'] ${'[class]'.repeat(BEATS_ANTD)}:focus-visible { outline-color: var(--fuse-primary-foreground); }
}
`

/** top-level keys only antd's theme has */
export const ANTD_KEYS = ['token', 'algorithm'] as const

export const antdAdapter: Adapter<ReturnType<typeof translateAntd>> = {
  name: 'antd',
  layer: 'antd',
  packages: { antd: '^6', '@ant-design/cssinjs': '^2' },
  translate: translateAntd,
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
    'focus.width': 'mapped',
    'z.modal': 'mapped',
    'z.popover': 'derived',
    'z.tooltip': 'derived',
    motion: 'mapped',
    'z.sticky': 'unsupported',
    'z.toast': 'unsupported',
    'focus.offset': 'unsupported',
    spacing: 'unsupported',
  },
  types: {
    imports: "import type { ThemeConfig } from 'antd'",
    theme:
      "Record<'light' | 'dark', { token: NonNullable<ThemeConfig['token']>; components: NonNullable<ThemeConfig['components']> }>",
    extensions: 'ThemeConfig',
  },
  runtimeEntry: { default: 'tw-fuse/antd', next: 'tw-fuse/antd/next' },
  nextPackages: { '@ant-design/nextjs-registry': '^1' },
  rendersAtRequest: true,
  css: { bridge: BRIDGE_CSS },
  ssrCss: antdSsrCss,
  check: checkAntdExtensions,
  // motionDurationMid, motionEaseInOut
  motion: { duration: 200, easing: 'cubic-bezier(0.645, 0.045, 0.355, 1)' },
  // xs is below sm, not a width of its own
  breakpoints: { sm: 576, md: 768, lg: 992, xl: 1200, xxl: 1600, xxxl: 1920 },
  themeMarks: {
    find: extensions => topKeys(extensions, ANTD_KEYS),
    shape: "token, and components.Button with antd's token names",
  },
}
