import { defineConfig } from '@playwright/test'

const PORT = 5199

// Specs regenerate the fixture (layer orders): one worker, in file order
export default defineConfig({
  testDir: '.',
  testMatch: '*.spec.ts',
  testIgnore: 'ssr.spec.ts', // server rendering runs against the Next fixture (playwright.next.config.ts)
  workers: 1,
  fullyParallel: false,
  reporter: [['list']],
  use: { baseURL: `http://localhost:${PORT}`, browserName: 'chromium' },
  webServer: {
    command: 'npx vite --config fixtures/vite/vite.config.ts',
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 60_000,
  },
})
