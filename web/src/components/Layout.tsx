import { Suspense, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { Breadcrumbs } from './Breadcrumbs'
import { DisclaimerBanner } from './DisclaimerBanner'
import { PageLoadFallback } from './PageLoadFallback'
import { SkipLink } from './SkipLink'
import { WorkspaceTabs } from './WorkspaceTabs'
import { useTheme } from '../context/ThemeContext'
import { useProfile } from '../context/ProfileContext'
import { profileKindBadgeClass, profileKindLabel } from '../lib/profileBadges'
import { APP_VERSION } from '../lib/appVersion'
import type { LucideIcon } from 'lucide-react'
import { PRIMARY_WORKSPACES, SECONDARY_NAV } from '../lib/workspaces'

function SidebarLink({
  to,
  label,
  icon: Icon,
  collapsed,
  onNavigate,
}: {
  to: string
  label: string
  icon: LucideIcon
  collapsed: boolean
  onNavigate?: () => void
}) {
  return (
    <NavLink
      to={to}
      title={collapsed ? label : undefined}
      onClick={onNavigate}
      className={({ isActive }) =>
        `flex items-center gap-2 rounded-md px-2.5 py-2 text-sm transition-colors ${
          isActive
            ? 'bg-teal-800 font-medium text-white dark:bg-teal-700'
            : 'tpl-nav-inactive'
        }`
      }
    >
      <Icon className="size-[1.125rem] shrink-0" aria-hidden />
      {!collapsed ? <span className="truncate">{label}</span> : <span className="sr-only">{label}</span>}
    </NavLink>
  )
}

export function Layout() {
  const { theme, toggleTheme } = useTheme()
  const { activeProfile, dashboard, setActiveProfileId } = useProfile()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const { pathname } = useLocation()
  const path = pathname === '' ? '/' : pathname

  const workspaceActive = (entry: string, paths: string[]) =>
    path === entry || paths.some((p) => p !== '/' && path === p)

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-zinc-50 dark:bg-zinc-950">
      <SkipLink />
      <DisclaimerBanner />
      <div className="flex min-h-0 flex-1">
        <aside
          className={`hidden shrink-0 border-r border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 md:flex md:flex-col ${
            sidebarCollapsed ? 'w-[4.25rem]' : 'w-64'
          }`}
        >
          <div className="flex max-h-screen flex-col gap-2 overflow-y-auto p-3">
            <div className="border-b border-zinc-100 pb-3 dark:border-zinc-800">
              <NavLink
                to="/dashboard"
                className="block rounded-md px-2 py-1 hover:opacity-90"
                aria-label={`TransferPath Lab v${APP_VERSION}`}
              >
                {!sidebarCollapsed ? (
                  <>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-teal-800 dark:text-teal-400">
                      TransferPath Lab
                    </p>
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">v{APP_VERSION}</p>
                  </>
                ) : (
                  <p className="text-center text-xs font-bold text-teal-800 dark:text-teal-400">TP</p>
                )}
              </NavLink>
            </div>

            <label className="px-1 text-xs text-zinc-600 dark:text-zinc-300">
              {!sidebarCollapsed && <span className="mb-1 block font-medium text-zinc-700 dark:text-zinc-200">Active profile</span>}
              <select
                className="tpl-input w-full"
                value={dashboard.activeProfileId ?? ''}
                onChange={(e) => setActiveProfileId(e.target.value || null)}
                aria-label="Switch academic profile"
              >
                <option value="">— none —</option>
                {dashboard.profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                    {p.synthetic ? ' (demo)' : ' (personal)'}
                  </option>
                ))}
              </select>
            </label>

            <nav aria-label="Primary workspaces" className="flex flex-col gap-0.5">
              {PRIMARY_WORKSPACES.map((ws) => {
                const active = workspaceActive(ws.entry, ws.paths)
                const Icon = ws.icon
                return (
                  <NavLink
                    key={ws.id}
                    to={ws.entry}
                    title={sidebarCollapsed ? ws.label : undefined}
                    className={`flex items-center gap-2 rounded-md px-2.5 py-2 text-sm transition-colors ${
                      active
                        ? 'bg-teal-800 font-medium text-white dark:bg-teal-700'
                        : 'tpl-nav-inactive'
                    }`}
                  >
                    <Icon className="size-[1.125rem] shrink-0" aria-hidden />
                    {!sidebarCollapsed ? (
                      <span className="truncate">{ws.label}</span>
                    ) : (
                      <span className="sr-only">{ws.label}</span>
                    )}
                  </NavLink>
                )
              })}
            </nav>

            <nav
              aria-label="Help and settings"
              className="mt-2 border-t border-zinc-100 pt-3 dark:border-zinc-800"
            >
              {!sidebarCollapsed ? (
                <p className="mb-1 px-2 text-[10px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                  Help &amp; settings
                </p>
              ) : (
                <p className="sr-only">Help and settings</p>
              )}
              <div className="flex flex-col gap-0.5">
                {SECONDARY_NAV.map((item) => (
                  <SidebarLink
                    key={item.to}
                    to={item.to}
                    label={item.label}
                    icon={item.icon}
                    collapsed={sidebarCollapsed}
                  />
                ))}
              </div>
            </nav>

            <div className="mt-auto flex flex-col gap-2 border-t border-zinc-100 pt-3 dark:border-zinc-800">
              <button
                type="button"
                className="flex items-center justify-center gap-2 rounded-md border border-zinc-300 px-2 py-2 text-xs dark:border-zinc-600"
                onClick={() => setSidebarCollapsed((c) => !c)}
                aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              >
                {sidebarCollapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
                {!sidebarCollapsed && 'Collapse sidebar'}
              </button>
              <button
                type="button"
                className="rounded-md border border-zinc-300 px-2 py-2 text-xs dark:border-zinc-600"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              >
                {sidebarCollapsed ? (theme === 'dark' ? 'Light' : 'Dark') : theme === 'dark' ? 'Light theme' : 'Dark theme'}
              </button>
            </div>
          </div>
        </aside>

        {mobileOpen ? (
          <div className="fixed inset-0 z-50 flex md:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
            <button type="button" className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} aria-label="Close menu" />
            <div className="relative ml-auto flex h-full w-[min(100%,20rem)] flex-col overflow-y-auto bg-white p-4 shadow-xl dark:bg-zinc-900">
              <div className="mb-3 flex items-center justify-between">
                <p className="font-semibold">Workspaces</p>
                <button type="button" className="rounded-md border px-2 py-1 text-sm" onClick={() => setMobileOpen(false)}>
                  Close
                </button>
              </div>
              <label className="mb-3 block text-xs">
                Active profile
                <select
                  className="mt-1 w-full rounded-md border px-2 py-1.5 text-sm dark:border-zinc-600 dark:bg-zinc-950"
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
              <nav className="flex flex-col gap-1">
                {PRIMARY_WORKSPACES.map((ws) => (
                  <SidebarLink
                    key={ws.id}
                    to={ws.entry}
                    label={ws.label}
                    icon={ws.icon}
                    collapsed={false}
                    onNavigate={() => setMobileOpen(false)}
                  />
                ))}
              </nav>
              <nav className="mt-4 border-t pt-3">
                <p className="mb-2 text-xs font-semibold uppercase text-zinc-500">Help &amp; settings</p>
                {SECONDARY_NAV.map((item) => (
                  <SidebarLink
                    key={item.to}
                    to={item.to}
                    label={item.label}
                    icon={item.icon}
                    collapsed={false}
                    onNavigate={() => setMobileOpen(false)}
                  />
                ))}
              </nav>
              <button type="button" className="mt-4 rounded-md border px-3 py-2 text-sm" onClick={toggleTheme}>
                {theme === 'dark' ? 'Light theme' : 'Dark theme'}
              </button>
            </div>
          </div>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex items-center justify-between gap-2 border-b border-zinc-200 bg-white px-4 py-2.5 md:hidden dark:border-zinc-800 dark:bg-zinc-900">
            <button
              type="button"
              className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-600"
              onClick={() => setMobileOpen(true)}
            >
              Menu
            </button>
            <span className="truncate text-xs text-zinc-600 dark:text-zinc-400">
              {activeProfile ? (
                <>
                  {activeProfile.label}
                  {profileKindLabel(activeProfile) ? (
                    <span className={`ml-1 ${profileKindBadgeClass(activeProfile.synthetic)}`}>
                      {profileKindLabel(activeProfile)}
                    </span>
                  ) : null}
                </>
              ) : (
                'No profile'
              )}{' '}
              · v{APP_VERSION}
            </span>
          </header>
          <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
            <Breadcrumbs />
            <WorkspaceTabs />
            <Suspense fallback={<PageLoadFallback />}>
              <Outlet />
            </Suspense>
          </main>
          <footer className="border-t border-zinc-200 px-4 py-4 text-center text-xs text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
            Bunker Hill Community College · Wilfred Assolloh — decision-support tool, not official advising. v{APP_VERSION}{' '}
            · AI-assisted development; verify all institutional data with advisors.
          </footer>
        </div>
      </div>
    </div>
  )
}