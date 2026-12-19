import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The fixture runs the package from source: tw-fuse/* resolves into src/
const src = (path: string) => fileURLToPath(new URL(`../../../../src/${path}`, import.meta.url))

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      { find: /^tw-fuse\/react$/, replacement: src('runtime/react.ts') },
      { find: /^tw-fuse\/(antd|mui|mantine|chakra)$/, replacement: src('adapters/$1/provider.tsx') },
    ],
  },
  define: { 'import.meta.env.VITE_LIB': JSON.stringify(process.env.LIB ?? 'antd') },
  server: { port: Number(process.env.E2E_PORT ?? 5199), strictPort: true },
})
