import { test, expect } from '@playwright/test'

async function freshContext(page: import('@playwright/test').Page) {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('tpl_e2e_storage_initialized')) return
    localStorage.clear()
    sessionStorage.clear()
    sessionStorage.setItem('tpl_e2e_storage_initialized', '1')
  })
}

async function noHorizontalOverflow(page: import('@playwright/test').Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)
  expect(overflow).toBe(true)
}

test.describe('TransferPath Lab v1.3.0 personas', () => {
  test('1 — new BHCC student (0 credits) sees onboarding CTAs', async ({ page }) => {
    await freshContext(page)
    await page.goto('/#/')
    await expect(page.getByRole('link', { name: 'Create My Academic Profile' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Explore a Demo' })).toBeVisible()
  })

  test('2 — economics UMass: ECO 201+202 shows 2/3 (66.7%) on Overview and audit', async ({ page }) => {
    await freshContext(page)
    await page.goto('/#/onboarding')
    await page.getByPlaceholder('e.g. My BHCC plan').fill('Econ transfer test')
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
    await expect(page.getByRole('main').getByText('66.7%').first()).toBeVisible()
    await expect(page.getByRole('main').getByText('2/3').first()).toBeVisible()
    await page.goto('/#/degree-audit')
    await expect(page.getByRole('heading', { name: /Degree Audit/i })).toBeVisible({ timeout: 15_000 })
    await expect(page.getByTestId('mandatory-group-progress')).toBeVisible({ timeout: 15_000 })
    await expect(page.getByTestId('mandatory-group-progress')).toContainText('2/3')
    await expect(page.getByTestId('mandatory-group-progress')).toContainText('66.7%')
  })

  test('10 — explore demo without personal onboarding default', async ({ page }) => {
    await freshContext(page)
    await page.goto('/#/getting-started')
    await page.getByRole('button', { name: /Explore this demo/i }).first().click()
    await page.waitForURL('**/#/dashboard')
    await expect(page.locator('#main-content').getByText('Synthetic demo').first()).toBeVisible()
  })

  test('unknown route shows recovery page', async ({ page }) => {
    await freshContext(page)
    await page.goto('/#/nonexistent-route')
    await expect(page.getByRole('heading', { name: /Page not found/i })).toBeVisible()
    await expect(page.getByRole('link', { name: /Overview \(home\)/i })).toBeVisible()
  })

  test('mobile onboarding layout 390px', async ({ page }) => {
    await freshContext(page)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/#/')
    await expect(page.getByRole('link', { name: 'Create My Academic Profile' })).toBeVisible()
    await noHorizontalOverflow(page)
  })
})

test.describe('v1.3.0 security & privacy', () => {
  test('profile data stays local (no profile POST)', async ({ page }) => {
    await freshContext(page)
    const urls: string[] = []
    page.on('request', (req) => {
      if (req.method() === 'POST' && !req.url().includes('localhost')) urls.push(req.url())
    })
    await page.goto('/#/onboarding')
    await page.getByPlaceholder('e.g. My BHCC plan').fill('Privacy test')
    await page.getByRole('button', { name: /Save now/i }).click()
    await page.waitForURL('**/#/')
    expect(urls.filter((u) => /profile|dashboard|academic/i.test(u))).toHaveLength(0)
  })
})