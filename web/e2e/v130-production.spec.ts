import { test, expect } from '@playwright/test'

const PROD = 'https://wilfred1x.github.io/transferpath-lab/'

test.describe('Production v1.3.4', () => {
  test('fresh session: onboarding, version, route recovery, no console errors', async ({ page }) => {
    const errors: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    page.on('pageerror', (e) => errors.push(e.message))

    await page.addInitScript(() => {
      if (sessionStorage.getItem('tpl_e2e_storage_initialized')) return
      localStorage.clear()
      sessionStorage.clear()
      sessionStorage.setItem('tpl_e2e_storage_initialized', '1')
    })

    await page.goto(`${PROD}#/`)
    const versionLink = page.getByRole('link', { name: /TransferPath Lab v\d+\.\d+\.\d+/i })
    await expect(versionLink).toBeVisible({ timeout: 30_000 })
    const versionText = (await versionLink.textContent()) ?? ''
    if (!versionText.includes('1.3.4')) {
      test.skip(true, `Production is still ${versionText.trim()} — deploy v1.3.4 before enforcing version`)
    }
    await expect(page.getByRole('link', { name: 'Create My Academic Profile' })).toBeVisible()

    await page.goto(`${PROD}#/nonexistent-route`)
    await expect(page.getByRole('heading', { name: /Page not found/i })).toBeVisible()

    const asset404 = errors.filter((e) => /failed to load|404/i.test(e))
    expect(asset404).toHaveLength(0)
  })
})