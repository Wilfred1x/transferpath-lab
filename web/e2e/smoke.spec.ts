import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'

const release: string = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version

async function noHorizontalOverflow(page: import('@playwright/test').Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)
  expect(overflow).toBe(true)
}

test.describe('TransferPath Lab release smoke', () => {
  test('root URL lands on Overview dashboard', async ({ page }) => {
    await page.goto('#/')
    await expect(page.getByRole('heading', { name: /Overview/i })).toBeVisible()
    await noHorizontalOverflow(page)
  })

  test('dataset home still available at /#/home', async ({ page }) => {
    await page.goto('#/home')
    await expect(page.getByRole('heading', { name: /TransferPath Lab/i })).toBeVisible()
  })

  test('overview workspace and version label', async ({ page }) => {
    await page.goto('#/dashboard')
    await expect(page.getByRole('link', { name: `TransferPath Lab v${release}`, exact: true })).toBeVisible()
    await expect(page.getByRole('heading', { name: /Overview/i })).toBeVisible()
    await noHorizontalOverflow(page)
  })

  test('academic planner tabs and degree audit route', async ({ page }) => {
    await page.goto('#/degree-audit')
    await expect(page.getByRole('navigation', { name: /Academic Planner sections/i })).toBeVisible()
    await expect(page.getByRole('link', { name: /Partial Pathway Audit/i })).toBeVisible()
    await noHorizontalOverflow(page)
  })

  test('transfer explorer university route', async ({ page }) => {
    await page.goto('#/universities')
    await expect(page.getByRole('navigation', { name: /Transfer Explorer sections/i })).toBeVisible()
    await noHorizontalOverflow(page)
  })

  test('cost analysis economic simulator route', async ({ page }) => {
    await page.goto('#/economics')
    await expect(page.getByRole('navigation', { name: /Cost Analysis sections/i })).toBeVisible()
    await noHorizontalOverflow(page)
  })

  test('research lab benchmark table headers', async ({ page }) => {
    await page.goto('#/research-lab')
    await expect(page.getByRole('table').getByText('Optimizer results')).toBeVisible()
    await expect(page.getByRole('table').getByText('Baseline results')).toBeVisible()
    await noHorizontalOverflow(page)
  })

  test('publications descriptive titles', async ({ page }) => {
    await page.goto('#/publications')
    await expect(page.getByText('Executive Research Brief')).toBeVisible()
    await expect(page.getByRole('main').getByText(`bundled with TransferPath Lab v${release}`, { exact: false })).toBeVisible()
    await noHorizontalOverflow(page)
  })

  test('semester planner mismatch suppression UI', async ({ page }) => {
    await page.goto('#/getting-started')
    await page.getByRole('button', { name: /Explore this demo/i }).first().click()
    await page.waitForURL('**/#/dashboard')
    await page.goto('#/profile')
    await page.locator('label').filter({ hasText: 'Destination institution' }).locator('select').selectOption('mit')
    await page.goto('#/semester-planner')
    await expect(page.getByText('Planning suppressed')).toBeVisible()
    await noHorizontalOverflow(page)
  })

  test('direct URL persistence for equivalencies', async ({ page }) => {
    await page.goto('#/equivalencies')
    await expect(page.getByRole('heading', { name: /Equivalenc/i })).toBeVisible()
  })

  test('scenario lab incomplete cost notice area', async ({ page }) => {
    await page.goto('#/scenario-lab')
    await expect(page.getByRole('heading', { name: /Scenario Lab/i })).toBeVisible()
    await noHorizontalOverflow(page)
  })

  test('mobile viewport drawer', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('#/dashboard')
    await page.getByRole('button', { name: 'Menu' }).click()
    await expect(page.getByRole('dialog', { name: /Navigation menu/i })).toBeVisible()
    await noHorizontalOverflow(page)
  })

  test('dark theme toggle', async ({ page }) => {
    await page.goto('#/dashboard')
    await page.getByRole('button', { name: 'Switch to dark theme' }).click()
    await expect(page.locator('html')).toHaveClass(/dark/)
  })
})