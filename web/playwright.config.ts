import { defineConfig, devices } from '@playwright/test'

const captureOnly = Boolean(process.env.SCREENSHOT_SET || process.env.V122_SCREENSHOTS)
const production = Boolean(process.env.PLAYWRIGHT_PRODUCTION)

export default defineConfig({
  testDir: './e2e',
  // Production checks and optional historical screenshot sets are not part of
  // the pre-deployment gate: this gate always exercises the just-built dist.
  testMatch: production
    ? '**/v130-production.spec.ts'
    : captureOnly
      ? ['**/*capture*.spec.ts', '**/v122-verify.spec.ts']
      : ['**/smoke.spec.ts', '**/v130-personas.spec.ts', '**/v131-audit.spec.ts', '**/v150-regressions.spec.ts'],
  timeout: 60_000,
  retries: 0,
  workers: process.env.CI ? 2 : undefined,
  use: {
    baseURL: 'http://127.0.0.1:4173/transferpath-lab/',
    trace: 'retain-on-failure',
  },
  webServer: production ? undefined : {
    command: 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173/transferpath-lab/',
    reuseExistingServer: false,
    timeout: 120_000,
  },
  projects: [{
    name: 'chromium',
    use: {
      ...devices['Desktop Chrome'],
      headless: true,
      // Optional preinstalled browser for restricted local development hosts.
      launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
        ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH }
        : undefined,
    },
  }],
})
