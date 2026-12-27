import { NavLink, Outlet } from 'react-router-dom'
import { DisclaimerBanner } from './DisclaimerBanner'
import { SkipLink } from './SkipLink'
import { useTheme } from '../context/ThemeContext'

const navItems: Array<{ to: string; label: string }> = [
  { to: '/', label: 'Home' },
  { to: '/getting-started', label: 'Getting Started' },
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/profile', label: 'Academic Profile' },
  { to: '/pathways', label: 'Pathway Builder' },
  { to: '/semester-planner', label: 'Semester Planner' },
  { to: '/degree-audit', label: 'Degree Audit' },
  { to: '/prerequisites', label: 'Prerequisite Explorer' },
  { to: '/universities', label: 'University Explorer' },
  { to: '/equivalencies', label: 'Equivalency Explorer' },
  { to: '/transfer-tracker', label: 'Transfer Tracker' },
  { to: '/economics', label: 'Economic Simulator' },
  { to: '/advisor-reports', label: 'Advisor Reports' },
  { to: '/data-sources', label: 'Data Quality' },
  { to: '/feedback', label: 'Feedback' },
  { to: '/privacy', label: 'Privacy' },
  { to: '/about', label: 'About' },
  { to: '/research-lab', label: 'Research Lab' },
  { to: '/publications', label: 'Publications' },
  { to: '/methodology', label: 'Methodology' },
  { to: '/documentation', label: 'Documentation' },
  { to: '/scenario-lab', label: 'Scenario Lab' },
]

export function Layout() {
  const { theme, toggleTheme } = useTheme()

  return (
    <div className="flex min-h-screen flex-col">
      <SkipLink />
      <DisclaimerBanner />
      <header className="border-b border-zinc-200 bg-white/90 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/90">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-teal-700 dark:text-teal-400">
              TransferPath Lab
            </p>
            <h1 className="text-lg font-semibold tracking-tight">Massachusetts Transfer Decision Support</h1>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-600 dark:hover:bg-zinc-800"
          >
            {theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </button>
        </div>
        <nav aria-label="Primary" className="overflow-x-auto border-t border-zinc-100 dark:border-zinc-800">
          <ul className="mx-auto flex max-w-7xl gap-1 px-2 py-2 text-sm">
            {navItems.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `block whitespace-nowrap rounded-md px-2.5 py-1.5 ${
                      isActive
                        ? 'bg-teal-700 text-white dark:bg-teal-600'
                        : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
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