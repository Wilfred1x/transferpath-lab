import type { LucideIcon } from 'lucide-react'
import {
  ArrowLeftRight,
  BookOpen,
  CircleHelp,
  DollarSign,
  FileText,
  FlaskConical,
  GraduationCap,
  Info,
  LayoutDashboard,
  MessageSquare,
  Shield,
} from 'lucide-react'

export type WorkspaceTab = { to: string; label: string }

export type WorkspaceDef = {
  id: string
  label: string
  icon: LucideIcon
  /** Primary entry route for sidebar navigation */
  entry: string
  tabs: WorkspaceTab[]
  paths: string[]
}

export const PRIMARY_WORKSPACES: WorkspaceDef[] = [
  {
    id: 'overview',
    label: 'Overview',
    icon: LayoutDashboard,
    entry: '/dashboard',
    tabs: [],
    paths: ['/dashboard', '/'],
  },
  {
    id: 'profile',
    label: 'Academic Profile',
    icon: GraduationCap,
    entry: '/profile',
    tabs: [],
    paths: ['/profile', '/advisor-reports'],
  },
  {
    id: 'planner',
    label: 'Academic Planner',
    icon: BookOpen,
    entry: '/semester-planner',
    tabs: [
      { to: '/semester-planner', label: 'Semester Planning' },
      { to: '/degree-audit', label: 'Partial Pathway Audit' },
      { to: '/prerequisites', label: 'Prerequisite Explorer' },
    ],
    paths: ['/semester-planner', '/degree-audit', '/prerequisites'],
  },
  {
    id: 'transfer',
    label: 'Transfer Explorer',
    icon: ArrowLeftRight,
    entry: '/universities',
    tabs: [
      { to: '/universities', label: 'University Explorer' },
      { to: '/pathways', label: 'Pathway Builder' },
      { to: '/equivalencies', label: 'Course Equivalencies' },
      { to: '/transfer-tracker', label: 'Transfer Requirements' },
    ],
    paths: ['/universities', '/pathways', '/equivalencies', '/transfer-tracker'],
  },
  {
    id: 'cost',
    label: 'Cost Analysis',
    icon: DollarSign,
    entry: '/economics',
    tabs: [
      { to: '/economics', label: 'Economic Simulator' },
      { to: '/scenario-lab', label: 'Scenario Comparisons' },
    ],
    paths: ['/economics', '/scenario-lab'],
  },
  {
    id: 'research',
    label: 'Research',
    icon: FlaskConical,
    entry: '/research-lab',
    tabs: [
      { to: '/research-lab', label: 'Research Benchmarks' },
      { to: '/publications', label: 'Publications' },
      { to: '/methodology', label: 'Methodology' },
      { to: '/data-sources', label: 'Data Quality & Provenance' },
    ],
    paths: ['/research-lab', '/publications', '/methodology', '/data-sources'],
  },
]

export const SECONDARY_NAV: Array<{ to: string; label: string; icon: LucideIcon }> = [
  { to: '/getting-started', label: 'Getting Started', icon: CircleHelp },
  { to: '/documentation', label: 'Documentation', icon: FileText },
  { to: '/about', label: 'About', icon: Info },
  { to: '/privacy', label: 'Privacy', icon: Shield },
  { to: '/feedback', label: 'Feedback', icon: MessageSquare },
]

export function workspaceForPath(pathname: string): WorkspaceDef | null {
  const p = pathname === '' ? '/' : pathname
  for (const ws of PRIMARY_WORKSPACES) {
    if (ws.paths.includes(p)) return ws
  }
  return null
}

export function isPathInWorkspace(pathname: string, ws: WorkspaceDef): boolean {
  return ws.paths.includes(pathname === '' ? '/' : pathname)
}