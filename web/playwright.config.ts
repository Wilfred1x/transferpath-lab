import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  testIgnore:
    process.env.SCREENSHOT_SET || process.env.V122_SCREENSHOTS
      ? process.env.SCREENSHOT_SET
        ? []
        : ['**/capture-screenshots.spec.ts']
      : ['**/capture-screenshots.spec.ts', '**/v122-verify.spec.ts'],
  timeout: 60_000,
  retries: 0,
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'off',
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4173',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: true,
    timeout: 120_000,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
})