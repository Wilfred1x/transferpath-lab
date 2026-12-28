import { Suspense, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { Breadcrumbs } from './Breadcrumbs'
import { DisclaimerBanner } from './DisclaimerBanner'
import { PageLoadFallback } from './PageLoadFallback'
import { SkipLink } from './SkipLink'
import { useTheme } from '../context/ThemeContext'
import { useProfile } from '../context/ProfileContext'

type NavItem = { to: string; label: string }

const NAV_SECTIONS: Array<{ id: string; label: string; items: NavItem[] }> = [
  {
    id: 'workspace',
    label: 'My Workspace',
    items: [
      { to: '/dashboard', label: 'Dashboard' },
      { to: '/profile', label: 'Academic Profile' },
      { to: '/semester-planner', label: 'Semester Planner' },
      { to: '/degree-audit', label: 'Degree Audit' },
      { to: '/transfer-tracker', label: 'Transfer Tracker' },
    ],
  },
  {
    id: 'explore',
    label: 'Explore',
    items: [
      { to: '/pathways', label: 'Pathway Builder' },
      { to: '/prerequisites', label: 'Prerequisite Explorer' },
      { to: '/equivalencies', label: 'Equivalency Explorer' },
      { to: '/universities', label: 'University Explorer' },
      { to: '/economics', label: 'Economic Simulator' },
    ],
  },
  {
    id: 'research',
    label: 'Research',
    items: [
      { to: '/research-lab', label: 'Research Lab' },
      { to: '/scenario-lab', label: 'Scenario Lab' },
      { to: '/publications', label: 'Publications' },
      { to: '/methodology', label: 'Methodology' },
    ],
  },
  {
    id: 'support',
    label: 'Support',
    items: [
      { to: '/getting-started', label: 'Getting Started' },
      { to: '/data-sources', label: 'Data Quality' },
      { to: '/documentation', label: 'Documentation' },
      { to: '/about', label: 'About' },
      { to: '/privacy', label: 'Privacy' },
      { to: '/feedback', label: 'Feedback' },
    ],
  },
]

function SidebarNav({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-4" aria-label="Primary">
      <NavLink
        to="/"
        onClick={onNavigate}
        className={({ isActive }) =>
          `rounded-lg px-3 py-2 text-sm font-medium ${
            isActive
              ? 'bg-teal-700 text-white dark:bg-teal-600'
              : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800'
          }`
        }
      >
        Home
      </NavLink>
      {NAV_SECTIONS.map((section) => (
        <div key={section.id}>
          {!collapsed ? (
            <p className="mb-1 px-2 text-[10px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              {section.label}
            </p>
          ) : (
            <p className="sr-only">{section.label}</p>
          )}
          <ul className="flex flex-col gap-0.5">
            {section.items.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  title={collapsed ? item.label : undefined}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `block rounded-lg px-3 py-2 text-sm ${
                      isActive
                        ? 'bg-teal-700 font-medium text-white dark:bg-teal-600'
                        : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800'
                    }`
                  }
                >
                  {collapsed
                    ? ({
                        '/dashboard': 'Dash',
                        '/profile': 'Prof',
                        '/semester-planner': 'Plan',
                        '/degree-audit': 'Aud',
                        '/transfer-tracker': 'Trk',
                        '/pathways': 'Path',
                        '/prerequisites': 'Pre',
                        '/equivalencies': 'Eq',
                        '/universities': 'Uni',
                        '/economics': 'Econ',
                        '/research-lab': 'Lab',
                        '/scenario-lab': 'Scen',
                        '/publications': 'Pub',
                        '/methodology': 'Meth',
                        '/getting-started': 'Strt',
                        '/data-sources': 'Data',
                        '/documentation': 'Doc',
                        '/about': 'Abt',
                        '/privacy': 'Priv',
                        '/feedback': 'Fbk',
                      }[item.to] ?? item.label.slice(0, 3))
                    : item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  )
}

export function Layout() {
  const { theme, toggleTheme } = useTheme()
  const { activeProfile, dashboard, setActiveProfileId } = useProfile()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="flex min-h-screen flex-col">
      <SkipLink />
      <DisclaimerBanner />
      <div className="flex min-h-0 flex-1">
        <aside
          className={`hidden shrink-0 border-r border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 md:block ${
            sidebarCollapsed ? 'w-16' : 'w-60'
          }`}
        >
          <div className="sticky top-0 flex max-h-screen flex-col gap-3 overflow-y-auto p-3">
            <div className="border-b border-zinc-100 pb-3 dark:border-zinc-800">
              <NavLink to="/" className="block hover:opacity-90" aria-label="TransferPath Lab v1.1.4">
                {!sidebarCollapsed ? (
                  <>
                    <p className="text-xs font-medium uppercase tracking-wide text-teal-700 dark:text-teal-400">
                      TransferPath Lab
                    </p>
                    <p className="text-sm font-semibold">v1.1.4</p>
                  </>
                ) : (
                  <p className="text-center text-xs font-bold text-teal-700">TP</p>
                )}
              </NavLink>
            </div>
            <label className="text-xs text-zinc-600 dark:text-zinc-400">
              {!sidebarCollapsed && <span className="mb-1 block">Active profile</span>}
              <select
                className="w-full rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm dark:border-zinc-600 dark:bg-zinc-950"
                value={dashboard.activeProfileId ?? ''}
                onChange={(e) => setActiveProfileId(e.target.value || null)}
                aria-label="Switch academic profile"
              >
                <option value="">— none —</option>
                {dashboard.profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
            <SidebarNav collapsed={sidebarCollapsed} />
            <div className="mt-auto flex flex-col gap-2 border-t border-zinc-100 pt-3 dark:border-zinc-800">
              <button
                type="button"
                className="rounded-lg border border-zinc-300 px-2 py-1.5 text-xs dark:border-zinc-600"
                onClick={() => setSidebarCollapsed((c) => !c)}
                title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              >
                {sidebarCollapsed ? '»' : 'Collapse'}
              </button>
              <button
                type="button"
                className="rounded-lg border border-zinc-300 px-2 py-1.5 text-xs dark:border-zinc-600"
                onClick={toggleTheme}
                title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              >
                {sidebarCollapsed ? (theme === 'dark' ? '☀' : '☾') : theme === 'dark' ? 'Light theme' : 'Dark theme'}
              </button>
            </div>
          </div>
        </aside>

        {mobileOpen ? (
          <div className="fixed inset-0 z-40 flex md:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
            <button
              type="button"
              className="absolute inset-0 bg-black/40"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
            />
            <div className="relative ml-auto flex h-full w-[min(100%,18rem)] flex-col overflow-y-auto bg-white p-4 shadow-lg dark:bg-zinc-900">
              <div className="mb-3 flex items-center justify-between">
                <p className="font-semibold">Menu</p>
                <button type="button" className="text-sm" onClick={() => setMobileOpen(false)}>
                  Close
                </button>
              </div>
              <label className="mb-3 block text-xs">
                Profile
                <select
                  className="mt-1 w-full rounded-md border px-2 py-1 text-sm dark:border-zinc-600 dark:bg-zinc-950"
                  value={dashboard.activeProfileId ?? ''}
                  onChange={(e) => setActiveProfileId(e.target.value || null)}
                >
                  <option value="">— none —</option>
                  {dashboard.profiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </label>
              <SidebarNav collapsed={false} onNavigate={() => setMobileOpen(false)} />
              <button type="button" className="mt-4 rounded-lg border px-3 py-2 text-sm" onClick={toggleTheme}>
                {theme === 'dark' ? 'Light theme' : 'Dark theme'}
              </button>
            </div>
          </div>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex items-center justify-between gap-2 border-b border-zinc-200 bg-white/90 px-4 py-2 backdrop-blur md:hidden dark:border-zinc-800 dark:bg-zinc-900/90">
            <button
              type="button"
              className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-600"
              onClick={() => setMobileOpen(true)}
            >
              Menu
            </button>
            <span className="truncate text-xs text-zinc-600 dark:text-zinc-400">
              {activeProfile ? activeProfile.label : 'No profile'}
            </span>
          </header>
          <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
            <Breadcrumbs />
            <Suspense fallback={<PageLoadFallback />}>
              <Outlet />
            </Suspense>
          </main>
          <footer className="border-t border-zinc-200 px-4 py-4 text-center text-xs text-zinc-500 dark:border-zinc-800">
            Bunker Hill Community College · Wilfred Assolloh — decision-support research tool, not official advising.
          </footer>
        </div>
      </div>
    </div>
  )
}