// e2e fixture: the library, the layer order and an override come from the environment, so one app serves every run
export default {
  library: process.env.LIB ?? 'antd',
  theme: { colors: { success: 'emerald' }, override: process.env.OVERRIDE ? JSON.parse(process.env.OVERRIDE) : undefined },
  layers: process.env.LAYERS ? JSON.parse(process.env.LAYERS) : undefined,
  // kept under src/ to exercise outDir; the default is tw-fuse/ at the root
  outDir: 'src/tw-fuse',
}
