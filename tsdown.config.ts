import { defineConfig } from 'tsdown'
import { adapters } from './src/adapters/index.ts'

// One entry per package.json export (output path = entry key), plus the CLI. Libraries, React and Tailwind are
// peers, so tsdown keeps them external.
export default defineConfig({
  entry: {
    index: 'src/index.ts',
    'cli/main': 'src/cli/main.ts',
    'runtime/react': 'src/runtime/react.ts',
    'runtime/mode-script': 'src/runtime/mode-script.tsx',
    ...Object.fromEntries(
      Object.keys(adapters).flatMap(lib => [
        [`adapters/${lib}/provider`, `src/adapters/${lib}/provider.tsx`],
        [`adapters/${lib}/next`, `src/adapters/${lib}/next.tsx`],
      ]),
    ),
  },
  format: 'esm',
  // node: the CLI imports node: built-ins; runtime entries have no Node code and every dependency is a peer (external)
  platform: 'node',
  // keep .js / .d.ts: package.json exports name them (platform node would default to .mjs)
  fixedExtension: false,
  dts: true,
  outDir: 'dist',
  clean: true,
})
