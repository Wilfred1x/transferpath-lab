import { test, chromium } from '@playwright/test'
import path from 'node:path'

const ARTIFACTS = '/opt/cursor/artifacts'
const BASE = 'http://127.0.0.1:4173'

test.describe.configure({ mode: 'serial' })

async function freshPage(viewport: { width: number; height: number }) {
  const browser = await chromium.launch()
  const context = await browser.newContext({ viewport })
  await context.addInitScript(() => {
    localStorage.clear()
    sessionStorage.clear()
  })
  const page = await context.newPage()
  return { browser, page }
}

test('v1.3.0 verification screenshots (requires preview server)', async () => {
  {
    const { browser, page } = await freshPage({ width: 1280, height: 800 })
    await page.goto(`${BASE}/#/`)
    await page.waitForLoadState('networkidle')
    await page.screenshot({ path: path.join(ARTIFACTS, 'v130_onboarding_desktop.png') })
    await browser.close()
  }
  {
    const { browser, page } = await freshPage({ width: 1280, height: 800 })
    await page.goto(`${BASE}/#/onboarding`)
    await page.waitForLoadState('networkidle')
    await page.screenshot({ path: path.join(ARTIFACTS, 'v130_onboarding_wizard.png') })
    await browser.close()
  }
  {
    const { browser, page } = await freshPage({ width: 390, height: 844 })
    await page.goto(`${BASE}/#/`)
    await page.waitForLoadState('networkidle')
    await page.screenshot({ path: path.join(ARTIFACTS, 'v130_onboarding_mobile.png') })
    await browser.close()
  }
  {
    const { browser, page } = await freshPage({ width: 1280, height: 800 })
    await page.goto(`${BASE}/#/onboarding`)
    await page.getByPlaceholder('e.g. My BHCC plan').fill('ECO progress demo')
    await page.getByRole('button', { name: /Continue/i }).first().click()
    await page.getByRole('button', { name: /Continue/i }).first().click()
    await page.locator('label').filter({ hasText: 'Destination institution' }).locator('select').selectOption('umass-amherst')
    await page
      .locator('label')
      .filter({ hasText: 'Documented pathway map' })
      .locator('select')
      .selectOption('map-bhcc-economics-liberal-arts-umass-amherst')
    await page.getByRole('button', { name: /Continue/i }).first().click()
    await page.locator('label').filter({ hasText: /ECO 201/i }).locator('input[type=checkbox]').check()
    await page.locator('label').filter({ hasText: /ECO 202/i }).locator('input[type=checkbox]').check()
    await page.getByRole('button', { name: /Continue/i }).first().click()
    await page.getByRole('button', { name: /Continue/i }).first().click()
    await page.getByRole('button', { name: /Open my Overview dashboard/i }).click()
    await page.waitForURL('**/#/')
    await page.waitForLoadState('networkidle')
    await page.screenshot({ path: path.join(ARTIFACTS, 'v130_overview_eco_progress.png') })
    await browser.close()
  }
  {
    const { browser, page } = await freshPage({ width: 1280, height: 800 })
    await page.goto(`${BASE}/#/getting-started`)
    await page.getByRole('button', { name: /Explore this demo/i }).first().click()
    await page.waitForURL('**/#/dashboard')
    await page.goto(`${BASE}/#/semester-planner`)
    await page.waitForLoadState('networkidle')
    await page.screenshot({ path: path.join(ARTIFACTS, 'v130_planner_plain_language.png') })
    await browser.close()
  }
  {
    const { browser, page } = await freshPage({ width: 1280, height: 800 })
    await page.goto(`${BASE}/#/nonexistent-route`)
    await page.waitForLoadState('networkidle')
    await page.screenshot({ path: path.join(ARTIFACTS, 'v130_not_found_recovery.png') })
    await browser.close()
  }
})