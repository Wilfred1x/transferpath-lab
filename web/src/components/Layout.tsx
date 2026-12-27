import { NavLink, Outlet } from 'react-router-dom'
import { DisclaimerBanner } from './DisclaimerBanner'
import { SkipLink } from './SkipLink'
import { useTheme } from '../context/ThemeContext'
import { useProfile } from '../context/ProfileContext'

type NavItem = { to: string; label: string }

const NAV_GROUPS: Array<{ id: string; label: string; items: NavItem[] }> = [
  {
    id: 'plan',
    label: 'Plan',
    items: [
      { to: '/dashboard', label: 'Dashboard' },
      { to: '/getting-started', label: 'Getting Started' },
      { to: '/profile', label: 'Academic Profile' },
      { to: '/semester-planner', label: 'Semester Planner' },
      { to: '/degree-audit', label: 'Degree Audit' },
    ],
  },
  {
    id: 'transfer',
    label: 'Transfer',
    items: [
      { to: '/pathways', label: 'Pathway Builder' },
      { to: '/transfer-tracker', label: 'Transfer Tracker' },
      { to: '/equivalencies', label: 'Equivalency Explorer' },
      { to: '/prerequisites', label: 'Prerequisite Explorer' },
      { to: '/universities', label: 'University Explorer' },
    ],
  },
  {
    id: 'tools',
    label: 'Tools',
    items: [
      { to: '/economics', label: 'Economic Simulator' },
      { to: '/advisor-reports', label: 'Advisor Reports' },
      { to: '/scenario-lab', label: 'Scenario Lab' },
      { to: '/data-sources', label: 'Data Quality' },
    ],
  },
  {
    id: 'research',
    label: 'Research',
    items: [
      { to: '/research-lab', label: 'Research Lab' },
      { to: '/publications', label: 'Publications' },
      { to: '/methodology', label: 'Methodology' },
    ],
  },
  {
    id: 'about',
    label: 'About',
    items: [
      { to: '/documentation', label: 'Documentation' },
      { to: '/about', label: 'About' },
      { to: '/privacy', label: 'Privacy' },
      { to: '/feedback', label: 'Feedback' },
    ],
  },
]

function NavGroup({ label, items }: { label: string; items: NavItem[] }) {
  return (
    <div className="min-w-0">
      <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">{label}</p>
      <ul className="flex flex-col gap-0.5">
        {items.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              className={({ isActive }) =>
                `block rounded-md px-2 py-1 text-sm ${
                  isActive
                    ? 'bg-teal-700 font-medium text-white dark:bg-teal-600'
                    : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800'
                }`
              }
            >
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Layout() {
  const { theme, toggleTheme } = useTheme()
  const { activeProfile } = useProfile()

  return (
    <div className="flex min-h-screen flex-col">
      <SkipLink />
      <DisclaimerBanner />
      <header className="border-b border-zinc-200 bg-white/90 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/90">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div>
            <NavLink to="/" className="block hover:opacity-90">
              <p className="text-xs font-medium uppercase tracking-wide text-teal-700 dark:text-teal-400">
                TransferPath Lab
              </p>
              <p className="text-lg font-semibold tracking-tight" id="site-title">
                Massachusetts Transfer Decision Support
              </p>
            </NavLink>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {activeProfile ? (
              <span
                className="max-w-[14rem] truncate rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-medium text-teal-900 dark:border-teal-800 dark:bg-teal-950/50 dark:text-teal-100"
                title={activeProfile.label}
              >
                Profile: {activeProfile.label}
              </span>
            ) : (
              <span className="rounded-full border border-zinc-200 px-3 py-1 text-xs text-zinc-500 dark:border-zinc-700">
                No active profile
              </span>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-600 dark:hover:bg-zinc-800"
            >
              {theme === 'dark' ? 'Light mode' : 'Dark mode'}
            </button>
          </div>
        </div>
        <nav aria-label="Primary" className="border-t border-zinc-100 px-4 py-3 dark:border-zinc-800">
          <div className="mx-auto flex max-w-7xl flex-col gap-3">
            <div className="flex flex-wrap gap-2">
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `rounded-md px-3 py-1.5 text-sm font-medium ${
                    isActive ? 'bg-teal-700 text-white' : 'border border-zinc-200 dark:border-zinc-700'
                  }`
                }
              >
                Home
              </NavLink>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
              {NAV_GROUPS.map((g) => (
                <NavGroup key={g.id} label={g.label} items={g.items} />
              ))}
            </div>
          </div>
        </nav>
      </header>
      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
        <Outlet />
      </main>
      <footer className="border-t border-zinc-200 px-4 py-4 text-center text-xs text-zinc-500 dark:border-zinc-800">
        Wilfred Assolloh, Bunker Hill Community College —{' '}
        <a href="mailto:wilfred.assolloh@bhcc.edu" className="underline">
          wilfred.assolloh@bhcc.edu
        </a>
      </footer>
    </div>
  )
}