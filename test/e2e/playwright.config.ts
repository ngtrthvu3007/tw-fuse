import { defineConfig } from '@playwright/test'

const PORT = Number(process.env.E2E_PORT ?? 5199)
// BROWSER=webkit or firefox: run the same specs there (npx playwright install <name> first)
const BROWSER = (process.env.BROWSER ?? 'chromium') as 'chromium' | 'firefox' | 'webkit'

// Specs regenerate the fixture (layer orders): one worker, in file order
export default defineConfig({
  testDir: '.',
  testMatch: '*.spec.ts',
  testIgnore: 'ssr.spec.ts', // runs against the Next fixture (playwright.next.config.ts)
  workers: 1,
  fullyParallel: false,
  reporter: [['list']],
  use: { baseURL: `http://localhost:${PORT}`, browserName: BROWSER },
  webServer: {
    command: 'npx vite --config fixtures/vite/vite.config.ts',
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 60_000,
  },
})
