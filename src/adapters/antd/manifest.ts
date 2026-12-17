import type { Adapter } from '../contract.ts'
import { antdSsrCss } from './ssr.ts'
import { checkAntdExtensions, translateAntd } from './translate.ts'

// antd draws the ring with colorPrimaryBorder, which is also the ground of a pressed button: the
// button's own token is a tint, and the ring is put back here
// by antd's variant class, since prefixCls can rename .ant-btn; repeated for its specificity
const BEATS_ANTD = 4
const BRIDGE_CSS = `@layer antd {
  ${"[class*='-btn-variant-']".repeat(BEATS_ANTD)}:focus-visible { outline-color: var(--fuse-ring); }
}
`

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
  motion: { duration: '200ms', easing: 'cubic-bezier(0.645, 0.045, 0.355, 1)' },
}
