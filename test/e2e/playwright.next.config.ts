import { defineConfig } from '@playwright/test'

const PORT = Number(process.env.E2E_NEXT_PORT ?? 5300)

// Serves the production build of e2e/fixtures/next (run.ts --next builds it first)
export default defineConfig({
  testDir: '.',
  testMatch: 'ssr.spec.ts',
  workers: 1,
  reporter: [['list']],
  use: { baseURL: `http://localhost:${PORT}`, browserName: 'chromium' },
  webServer: {
    command: `npx next start fixtures/next -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 60_000,
  },
})
