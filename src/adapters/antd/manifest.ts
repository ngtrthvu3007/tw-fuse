import type { Adapter } from '../contract.ts'
import { antdSsrCss } from './ssr.ts'
import { checkAntdExtensions, translateAntd } from './translate.ts'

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
  ssrCss: antdSsrCss,
  check: checkAntdExtensions,
  // its buttons' colour transition
  motion: { duration: '200ms', easing: 'cubic-bezier(0.645, 0.045, 0.355, 1)' },
}
