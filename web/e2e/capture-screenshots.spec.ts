import { test, chromium } from '@playwright/test'
import path from 'node:path'

const ARTIFACTS = '/opt/cursor/artifacts'

test.describe.configure({ mode: 'serial' })

async function shot(
  route: string,
  file: string,
  viewport: { width: number; height: number },
  dark = false,
) {
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport })
  if (route === '/#/dashboard') {
    await page.goto('http://127.0.0.1:4173/#/getting-started')
    await page.waitForLoadState('networkidle')
    const importBtn = page.getByRole('button', { name: 'Import into Dashboard' }).first()
    if (await importBtn.isVisible()) await importBtn.click()
    await page.waitForURL('**/#/dashboard')
  } else {
    await page.goto(`http://127.0.0.1:4173${route}`)
  }
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(400)
  if (dark) {
    const themeBtn = page.getByRole('button', { name: /Switch to dark theme/i })
    if (await themeBtn.isVisible()) await themeBtn.click()
    await page.waitForTimeout(200)
  }
  await page.screenshot({ path: path.join(ARTIFACTS, file), fullPage: false })
  await browser.close()
}

const BEFORE_ROUTES: Array<{ route: string; file: string; w: number; h: number; dark?: boolean }> = [
  { route: '/#/dashboard', file: 'before_overview_light.png', w: 1280, h: 800 },
  { route: '/#/dashboard', file: 'before_overview_dark.png', w: 1280, h: 800, dark: true },
  { route: '/#/prerequisites', file: 'before_prereq_light.png', w: 1280, h: 800 },
  { route: '/#/universities', file: 'before_transfer_light.png', w: 1280, h: 800 },
  { route: '/#/economics', file: 'before_cost_light.png', w: 1280, h: 800 },
  { route: '/#/research-lab', file: 'before_research_light.png', w: 1280, h: 800 },
  { route: '/#/dashboard', file: 'before_mobile_390.png', w: 390, h: 844 },
]

const AFTER_ROUTES: Array<{ route: string; file: string; w: number; h: number; dark?: boolean }> = [
  { route: '/#/dashboard', file: 'after_overview_light.png', w: 1280, h: 800 },
  { route: '/#/dashboard', file: 'after_overview_dark.png', w: 1280, h: 800, dark: true },
  { route: '/#/prerequisites', file: 'after_prereq_light.png', w: 1280, h: 800 },
  { route: '/#/prerequisites', file: 'after_prereq_dark.png', w: 1280, h: 800, dark: true },
  { route: '/#/universities', file: 'after_transfer_light.png', w: 1280, h: 800 },
  { route: '/#/economics', file: 'after_cost_light.png', w: 1280, h: 800 },
  { route: '/#/research-lab', file: 'after_research_light.png', w: 1280, h: 800 },
  { route: '/#/semester-planner', file: 'after_planner_light.png', w: 1280, h: 800 },
  { route: '/#/profile', file: 'after_profile_light.png', w: 1280, h: 800 },
  { route: '/#/dashboard', file: 'after_mobile_390.png', w: 390, h: 844 },
  { route: '/#/dashboard', file: 'after_tablet_768.png', w: 768, h: 1024 },
  { route: '/#/dashboard', file: 'after_wide_1920.png', w: 1920, h: 1080 },
]

test('capture screenshots (requires preview server)', async () => {
  const set = process.env.SCREENSHOT_SET === 'before' ? BEFORE_ROUTES : AFTER_ROUTES
  const routes = set
  for (const r of routes) {
    await shot(r.route, r.file, { width: r.w, height: r.h }, r.dark)
  }
})