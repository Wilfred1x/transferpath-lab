import { test, expect, type Page } from '@playwright/test'

async function loadEconDemo(page: Page) {
  await page.goto('#/getting-started')
  await page.getByRole('button', { name: 'Explore this demo (synthetic)' }).first().click()
  await expect(page).toHaveURL(/#\/dashboard$/)
}

async function selectGrade(page: Page, course: string, grade: string) {
  await page.getByPlaceholder('Search code or title').fill(course)
  const row = page.getByRole('row').filter({ hasText: course })
  await expect(row).toHaveCount(1)
  await row.getByRole('checkbox').check()
  await row.getByRole('combobox').selectOption(grade)
  await expect(row.getByRole('combobox')).toHaveValue(grade)
}

// These tests drive the actual browser-facing app and real bundled datasets,
// under the same base path as the deployed GitHub Pages application.
test.describe('v1.5.0 release-critical browser regressions', () => {
  test('fresh navigation via workspace links and tabs has no failed assets or runtime errors', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))
    page.on('response', (response) => {
      if (response.status() >= 400 && response.url().includes('/transferpath-lab/')) {
        errors.push(`${response.status()} ${response.url()}`)
      }
    })
    await page.goto('#/')
    await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible()
    const nav = page.getByRole('navigation', { name: 'Primary workspaces' })
    await nav.getByRole('link', { name: 'Transfer Explorer' }).click()
    await expect(page).toHaveURL(/#\/universities$/)
    await page.getByRole('navigation', { name: 'Transfer Explorer sections' })
      .getByRole('link', { name: 'Course Equivalencies' }).click()
    await expect(page.getByRole('heading', { name: /Equivalenc/i })).toBeVisible()
    await nav.getByRole('link', { name: 'Cost Analysis' }).click()
    await expect(page.getByRole('heading', { name: 'Economic Simulator' })).toBeVisible()
    await page.getByRole('navigation', { name: 'Cost Analysis sections' })
      .getByRole('link', { name: 'Scenario Comparisons' }).click()
    await expect(page.getByRole('heading', { name: /Scenario Lab/i })).toBeVisible()
    await nav.getByRole('link', { name: 'Overview' }).click()
    await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible()
    expect(errors).toEqual([])
  })

  test('UMass Boston six credits per term uses $712.50 per credit plus documented fixed fees', async ({ page }) => {
    await page.goto('#/economics')
    await expect(page.getByRole('heading', { name: 'Economic Simulator' })).toBeVisible()
    await page.getByRole('combobox', { name: 'University', exact: true }).selectOption('umb')
    await page.getByLabel('University credits per term (assumption)').fill('6')
    await page.getByLabel('Years at university after transfer (assumption)').fill('2')
    const basis = page.locator('section').filter({
      has: page.getByRole('heading', { name: 'Verified tuition basis' }),
    })
    await expect(basis).toContainText('$712.50')
    await expect(basis).toContainText('$25')
    const universityKpi = page.locator('.tpl-kpi').filter({ hasText: /UMass Boston tuition \(modeled\)/ })
    await expect(universityKpi).toContainText('$17,200')
  })

  test('failed MAT-197 does not earn college credit or complete the mapped recommendation; passing retake does', async ({ page }) => {
    await loadEconDemo(page)
    await page.goto('#/profile')
    await selectGrade(page, 'MAT 197', 'F')
    await page.goto('#/degree-audit')
    const mat197 = page.getByRole('listitem').filter({ hasText: 'MAT 197' })
    await expect(mat197).toContainText('Remaining')
    await page.goto('#/dashboard')
    await expect(page.locator('.tpl-kpi').filter({ hasText: 'Earned credits (passing)' })).toHaveText(/Earned credits \(passing\)6/)
    await expect(page.locator('.tpl-kpi').filter({ hasText: 'Attempted credits' })).toHaveText(/Attempted credits10/)
    await page.goto('#/profile')
    await selectGrade(page, 'MAT 197', 'C+')
    await page.goto('#/degree-audit')
    await expect(mat197).toContainText('Completed')
    await page.goto('#/dashboard')
    await expect(page.locator('.tpl-kpi').filter({ hasText: 'Earned credits (passing)' })).toHaveText(/Earned credits \(passing\)10/)
    await page.reload()
    await expect(page.locator('.tpl-kpi').filter({ hasText: 'Earned credits (passing)' })).toHaveText(/Earned credits \(passing\)10/)
  })

  test('MIT destination does not inherit a UMass pathway audit or planner; correcting destination restores planner', async ({ page }) => {
    await loadEconDemo(page)
    await page.goto('#/profile')
    await page.getByLabel('Destination institution').selectOption('mit')
    await page.goto('#/degree-audit')
    await expect(page.getByText('Destination and pathway map do not match')).toBeVisible()
    await expect(page.getByTestId('mandatory-group-progress')).toHaveCount(0)
    await expect(page.getByText('No equivalency rows for this pathway selection.')).toBeVisible()
    await page.goto('#/semester-planner')
    await expect(page.getByText('Planning suppressed')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Generate Suggested Schedule' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Switch destination to match pathway' }).click()
    await expect(page.getByText('Planning suppressed')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Generate Suggested Schedule' })).toBeVisible()
  })

  test('Math pathway 4-credit cap schedules all four remaining courses in separate valid terms', async ({ page }) => {
    await page.goto('#/onboarding')
    await page.getByPlaceholder('e.g. My BHCC plan').fill('E2E mathematics student')
    await page.getByRole('button', { name: /Save now/i }).click()
    await page.goto('#/profile')
    await page.getByRole('combobox', { name: 'Pathway', exact: true }).selectOption('map-bhcc-math-concentration-umb')
    await page.getByLabel('Destination institution').selectOption('umb')
    await selectGrade(page, 'MAT 197', 'A')
    await selectGrade(page, 'MAT 281', 'A')
    await page.goto('#/semester-planner')
    await page.getByLabel('Maximum credits per term').fill('4')
    await page.getByRole('button', { name: 'Generate Suggested Schedule' }).click()
    await expect(page.getByText('Suggested schedule not applied')).toHaveCount(0)
    await expect(page.getByText('Plan has blocking issues')).toHaveCount(0)
    await expect(page.getByText('All remaining courses are scheduled.')).toBeVisible()
    const terms = page.getByRole('list', { name: /Term \d+ \((Fall|Spring)\) courses/ })
    await expect(terms).toHaveCount(4)
    for (const term of await terms.all()) {
      await expect(term.getByRole('listitem')).toHaveCount(1)
      await expect(term).toContainText('(4 cr)')
    }
    const termText = await terms.allTextContents()
    const semester = (course: string) => termText.findIndex((text) => text.includes(course))
    expect(semester('MAT 282')).toBeGreaterThanOrEqual(0)
    expect(semester('MAT 283')).toBeGreaterThan(semester('MAT 282'))
    expect(semester('MAT 285')).toBeGreaterThan(semester('MAT 282'))
    expect(semester('MAT 291')).toBeGreaterThanOrEqual(0)
  })
})
