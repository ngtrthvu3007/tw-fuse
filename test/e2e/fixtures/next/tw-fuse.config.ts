// e2e Next.js fixture: server rendering on; the library comes from the environment
export default {
  library: process.env.LIB ?? 'antd',
  ssr: 'next',
  outDir: 'tw-fuse',
  theme: { colors: { success: 'emerald' } },
}
