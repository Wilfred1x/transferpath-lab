import { Link, useLocation } from 'react-router-dom'

const LABELS: Record<string, string> = {
  '/': 'Home',
  '/getting-started': 'Getting Started',
  '/dashboard': 'Student Dashboard',
  '/profile': 'Academic Profile',
  '/semester-planner': 'Semester Planner',
  '/degree-audit': 'Degree Audit',
  '/pathways': 'Pathway Builder',
  '/transfer-tracker': 'Transfer Tracker',
  '/equivalencies': 'Equivalency Explorer',
  '/prerequisites': 'Prerequisite Explorer',
  '/universities': 'University Explorer',
  '/economics': 'Economic Simulator',
  '/advisor-reports': 'Advisor Reports',
  '/scenario-lab': 'Scenario Lab',
  '/data-sources': 'Data Quality',
  '/research-lab': 'Research Lab',
  '/publications': 'Publications',
  '/methodology': 'Methodology',
  '/documentation': 'Documentation',
  '/about': 'About',
  '/privacy': 'Privacy',
  '/feedback': 'Feedback',
}

export function Breadcrumbs() {
  const { pathname } = useLocation()
  if (pathname === '/' || pathname === '') return null
  const label = LABELS[pathname] ?? pathname.replace(/^\//, '')
  return (
    <nav aria-label="Breadcrumb" className="mb-4 text-sm text-zinc-600 dark:text-zinc-400">
      <ol className="flex flex-wrap items-center gap-1">
        <li>
          <Link to="/" className="hover:text-teal-700 dark:hover:text-teal-300">
            Home
          </Link>
        </li>
        <li aria-hidden="true">/</li>
        <li className="font-medium text-zinc-900 dark:text-zinc-100" aria-current="page">
          {label}
        </li>
      </ol>
    </nav>
  )
}