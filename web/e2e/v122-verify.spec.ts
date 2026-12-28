import { test, chromium } from '@playwright/test'
import path from 'node:path'

test('v1.2.2 verification screenshots', async () => {
  const browser = await chromium.launch()
  const viewport = { width: 1280, height: 800 }
  const base = 'http://127.0.0.1:4173'
  const artifacts = '/opt/cursor/artifacts'

  const page = await browser.newPage({ viewport })
  await page.goto(`${base}/#/`)
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(300)
  await page.screenshot({ path: path.join(artifacts, 'v122_root_overview.png') })

  await page.goto(`${base}/#/research-lab`)
  await page.waitForLoadState('networkidle')
  await page.getByText('Excluded from term-comparison chart').waitFor({ timeout: 15_000 })
  await page.getByRole('heading', { name: /Research Lab/i }).scrollIntoViewIfNeeded()
  await page.waitForTimeout(300)
  await page.screenshot({ path: path.join(artifacts, 'v122_research_benchmarks.png'), fullPage: true })

  await browser.close()
})