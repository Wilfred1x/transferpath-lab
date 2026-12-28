import { Link, useLocation } from 'react-router-dom'
import { workspaceForPath, PRIMARY_WORKSPACES } from '../lib/workspaces'

const LABELS: Record<string, string> = {
  '/': 'Home',
  '/getting-started': 'Getting Started',
  '/dashboard': 'Overview',
  '/profile': 'Academic Profile',
  '/semester-planner': 'Semester Planning',
  '/degree-audit': 'Partial Pathway Audit',
  '/pathways': 'Pathway Builder',
  '/transfer-tracker': 'Transfer Requirements',
  '/equivalencies': 'Course Equivalencies',
  '/prerequisites': 'Prerequisite Explorer',
  '/universities': 'University Explorer',
  '/economics': 'Economic Simulator',
  '/advisor-reports': 'Advisor Reports',
  '/scenario-lab': 'Scenario Comparisons',
  '/data-sources': 'Data Quality & Provenance',
  '/research-lab': 'Research Benchmarks',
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
  const ws = workspaceForPath(pathname)
  const pageLabel = LABELS[pathname] ?? pathname.replace(/^\//, '')
  const wsLabel = ws?.label ?? PRIMARY_WORKSPACES.find((w) => w.paths.includes(pathname))?.label

  return (
    <nav aria-label="Breadcrumb" className="mb-3 text-sm text-zinc-600 dark:text-zinc-400">
      <ol className="flex flex-wrap items-center gap-1">
        <li>
          <Link to="/dashboard" className="hover:text-teal-800 dark:hover:text-teal-300">
            Overview
          </Link>
        </li>
        {wsLabel && pageLabel !== wsLabel ? (
          <>
            <li aria-hidden="true">/</li>
            <li>
              <Link to={ws!.entry} className="hover:text-teal-800 dark:hover:text-teal-300">
                {wsLabel}
              </Link>
            </li>
          </>
        ) : null}
        <li aria-hidden="true">/</li>
        <li className="font-medium text-zinc-900 dark:text-zinc-100" aria-current="page">
          {pageLabel}
        </li>
      </ol>
    </nav>
  )
}