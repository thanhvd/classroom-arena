import { defineConfig, devices } from '@playwright/test'

const url = 'http://localhost:4317'

// Runs against the built files, so the content security policy is active in every test.
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  use: { ...devices['Desktop Chrome'], baseURL: url, trace: 'retain-on-failure' },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4317 --strictPort',
    url,
    reuseExistingServer: false,
  },
})
