import { NavLink, useLocation } from 'react-router-dom'
import { workspaceForPath } from '../lib/workspaces'

export function WorkspaceTabs() {
  const { pathname } = useLocation()
  const ws = workspaceForPath(pathname)
  if (!ws?.tabs.length) return null

  return (
    <nav aria-label={`${ws.label} sections`} className="mb-6 border-b border-zinc-200 dark:border-zinc-800">
      <ul className="-mb-px flex flex-wrap gap-1">
        {ws.tabs.map((tab) => (
          <li key={tab.to}>
            <NavLink
              to={tab.to}
              className={({ isActive }) =>
                `inline-block whitespace-nowrap rounded-t-md border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'border-teal-700 text-teal-800 dark:border-teal-500 dark:text-teal-200'
                    : 'border-transparent text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`
              }
            >
              {tab.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}