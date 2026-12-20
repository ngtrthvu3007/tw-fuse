// What a spec varies comes from the environment (LIB, THEME, OVERRIDE, MOTION, LAYERS, BREAKPOINTS): one app for every run
export default {
  library: process.env.LIB ?? 'antd',
  // radius 12: small controls must not turn into circles
  theme: process.env.THEME ? JSON.parse(process.env.THEME) : { colors: { success: 'emerald', warning: 'amber', info: 'sky' }, radius: 12, override: process.env.OVERRIDE ? JSON.parse(process.env.OVERRIDE) : undefined, motion: process.env.MOTION ? JSON.parse(process.env.MOTION) : undefined },
  layers: process.env.LAYERS ? JSON.parse(process.env.LAYERS) : undefined,
  breakpoints: process.env.BREAKPOINTS,
  // kept under src/ to exercise outDir; the default is tw-fuse/ at the root
  outDir: 'src/tw-fuse',
}
