import { test, expect, type Page } from '@playwright/test'
const VIEWPORTS = [375, 390, 768, 1024, 1440, 1920] as const

async function isolateStorage(page: Page) {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('tpl_e2e_storage_initialized')) return
    localStorage.clear()
    sessionStorage.clear()
    sessionStorage.setItem('tpl_e2e_storage_initialized', '1')
  })
}

async function waitForOverviewHydrated(page: Page) {
  await expect(page.getByRole('link', { name: /Create My Academic Profile/i })).toBeVisible({
    timeout: 20_000,
  })
  await expect(page.getByText(/Loading (page|verified public datasets)/i)).toHaveCount(0)
}

async function assertNoOverflow(page: Page) {
  const ok = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)
  expect(ok).toBe(true)
}

test.describe('v1.3.1 responsive matrix', () => {
  for (const width of VIEWPORTS) {
    for (const theme of ['light', 'dark'] as const) {
      test(`${width}px ${theme}`, async ({ page }) => {
        await isolateStorage(page)
        await page.setViewportSize({ width, height: width < 500 ? 844 : 800 })
        await page.goto('#/')
        if (theme === 'dark') {
          const btn = page.getByRole('button', { name: /Switch to dark theme/i })
          if (await btn.isVisible()) await btn.click()
        }
        await waitForOverviewHydrated(page)
        await assertNoOverflow(page)
        await page.keyboard.press('Tab')
        await expect(page.locator(':focus')).toBeVisible()
      })
    }
  }

  test('capture v1.3.2 desktop and mobile artifacts', async ({ page }, testInfo) => {
    await isolateStorage(page)
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('#/')
    await waitForOverviewHydrated(page)
    await page.screenshot({ path: testInfo.outputPath('desktop_light.png') })
    await page.getByRole('button', { name: /Switch to dark theme/i }).click()
    await waitForOverviewHydrated(page)
    await page.screenshot({ path: testInfo.outputPath('desktop_dark.png') })
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('#/')
    await waitForOverviewHydrated(page)
    await page.screenshot({ path: testInfo.outputPath('mobile_dark.png') })
  })
})

test.describe('v1.3.1 eight user scenarios', () => {
  test('1 first-time visitor', async ({ page }) => {
    await isolateStorage(page)
    await page.goto('#/')
    await expect(page.getByRole('link', { name: 'Create My Academic Profile' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Explore a Demo' })).toBeVisible()
    await expect(page.getByText('umass-amherst')).toHaveCount(0)
  })

  test('2 zero-credit onboarding to planner', async ({ page }) => {
    await isolateStorage(page)
    await page.goto('#/onboarding')
    await page.getByPlaceholder('e.g. My BHCC plan').fill('Zero credit student')
    await page.getByRole('button', { name: /Save now/i }).click()
    await page.goto('#/degree-audit')
    await expect(page.getByRole('heading', { name: /Degree Audit/i })).toBeVisible()
    await page.goto('#/semester-planner')
    await expect(page.getByRole('button', { name: 'Generate Suggested Schedule' })).toBeVisible()
  })

  test('3 synthetic demo opens editable Academic Profile', async ({ page }) => {
    await isolateStorage(page)
    await page.goto('#/getting-started')
    await page.getByRole('button', { name: /Explore this demo/i }).first().click()
    await page.goto('#/profile')
    await expect(page.getByRole('link', { name: 'Create Profile' })).toBeVisible()
  })

  test('4 destination mismatch suppresses planning', async ({ page }) => {
    await isolateStorage(page)
    await page.goto('#/getting-started')
    await page.getByRole('button', { name: /Explore this demo/i }).first().click()
    await page.goto('#/profile')
    await page.locator('label').filter({ hasText: 'Destination institution' }).locator('select').selectOption('mit')
    await page.goto('#/semester-planner')
    await expect(page.getByText('Planning suppressed')).toBeVisible()
  })

  test('5 MIT target unavailable progress', async ({ page }) => {
    await isolateStorage(page)
    await page.goto('#/getting-started')
    await page.getByRole('button', { name: /Explore this demo/i }).first().click()
    await page.goto('#/profile')
    await page.locator('label').filter({ hasText: 'Destination institution' }).locator('select').selectOption('mit')
    await page.goto('#/')
    await expect(page.getByText(/Unavailable|does not match|Destination institution/i).first()).toBeVisible()
  })

  test('6 part-time UMass tuition 30156', async ({ page }) => {
    await isolateStorage(page)
    await page.goto('#/economics')
    await expect(page.getByRole('heading', { name: /Economic Simulator/i })).toBeVisible()
    await page.getByRole('combobox', { name: 'University', exact: true }).selectOption('umass-amherst')
    await page.getByLabel('University credits per term (assumption)').fill('6')
    await page.getByLabel('Years at university after transfer (assumption)').fill('2')
    await expect(page.locator('.tpl-kpi').filter({ hasText: /UMass Amherst tuition \(modeled\)/ })).toContainText('$30,156')
    await expect(page.getByText(/1,256\.50/).first()).toBeVisible()
  })

  test('7 migration and persistence', async ({ page }) => {
    await isolateStorage(page)
    await page.goto('#/')
    await page.evaluate(() => {
      localStorage.setItem(
        'transferpath-lab-dashboard-v1',
        JSON.stringify({
          version: 1,
          profiles: [
            {
              id: 'legacy',
              label: 'Legacy',
              synthetic: false,
              name: 'L',
              completedCourseIds: [],
              grades: {},
              pathwayId: null,
              destinationInstitutionId: null,
              notes: '',
            },
          ],
          activeProfileId: 'legacy',
          updatedAt: '2026-01-01T00:00:00.000Z',
        }),
      )
    })
    await page.reload()
    await page.goto('#/dashboard')
    await expect(page.getByLabel('Switch academic profile')).toContainText('Legacy')
  })

  test('8 mobile drawer', async ({ page }) => {
    await isolateStorage(page)
    await page.setViewportSize({ width: 375, height: 844 })
    await page.goto('#/')
    await page.getByRole('button', { name: 'Menu' }).click()
    await expect(page.getByRole('dialog', { name: /Navigation menu/i })).toBeVisible()
    await assertNoOverflow(page)
  })
})