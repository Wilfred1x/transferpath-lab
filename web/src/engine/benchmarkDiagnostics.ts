export const SCHEDULER_HORIZON_TERMS = 40
export const TERM_SENTINEL_THRESHOLD = SCHEDULER_HORIZON_TERMS + 1

export interface BenchmarkRow {
  scenario_id: string
  archetype: string
  scenario_status?: string
  declared_status?: string
  baseline_terms: number
  advanced_terms: number
  baseline_feasible?: boolean
  advanced_feasible?: boolean
  baseline_cost_usd?: number | null
  advanced_cost_usd?: number | null
  course_pool_filter?: string
  term_horizon_sentinel?: boolean
}

export function isTermSentinel(row: BenchmarkRow): boolean {
  if (row.term_horizon_sentinel === true) return true
  return row.baseline_terms >= TERM_SENTINEL_THRESHOLD || row.advanced_terms >= TERM_SENTINEL_THRESHOLD
}

export function sentinelExplanation(row: BenchmarkRow, catalogCourseCount?: number): string {
  const pool = row.course_pool_filter ?? 'scoped'
  const n = catalogCourseCount ?? 333
  return (
    `Scenario "${row.scenario_id}" scheduled ${row.baseline_terms} baseline terms — the scheduler ` +
    `stops after ${SCHEDULER_HORIZON_TERMS} terms per catalog policy. This usually means the synthetic ` +
    `course pool ("${pool}"${pool === 'ALL' ? ` ≈ ${n} courses` : ''}) is too large for the horizon. ` +
    `Costs and bar charts exclude this run.`
  )
}

export function rowsForComparison(rows: BenchmarkRow[]): BenchmarkRow[] {
  return rows.filter((r) => !isTermSentinel(r))
}

/** Valid feasible runs only — excludes infeasible, incomplete_cutoff, and horizon sentinels. */
export function rowsForComparativeChart(rows: BenchmarkRow[]): BenchmarkRow[] {
  return rows.filter((r) => {
    if (isTermSentinel(r)) return false
    const status = r.scenario_status ?? ''
    if (status === 'infeasible' || status === 'incomplete_cutoff') return false
    return true
  })
}

export function formatBaselineResults(row: BenchmarkRow): string {
  if (row.scenario_status === 'infeasible') return 'infeasible'
  if (isTermSentinel(row)) return 'unavailable (horizon)'
  if (row.baseline_feasible === false) return 'unavailable'
  if (row.baseline_terms == null) return 'null'
  return `${row.baseline_terms} terms`
}

export function formatOptimizerResults(row: BenchmarkRow): string {
  if (row.scenario_status === 'infeasible') return 'infeasible'
  if (isTermSentinel(row)) return 'unavailable (horizon)'
  if (row.advanced_feasible === false) return 'unavailable'
  if (row.advanced_terms == null) return 'null'
  return `${row.advanced_terms} terms`
}

export function scenarioStatusBadge(status: string | undefined): {
  label: string
  className: string
} {
  switch (status) {
    case 'infeasible':
      return {
        label: 'infeasible',
        className: 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-100',
      }
    case 'incomplete_cutoff':
      return {
        label: 'incomplete cutoff',
        className: 'bg-amber-100 text-amber-950 dark:bg-amber-950 dark:text-amber-100',
      }
    case 'valid_optimal':
      return {
        label: 'valid optimal',
        className: 'bg-teal-100 text-teal-900 dark:bg-teal-950 dark:text-teal-100',
      }
    case 'valid_heuristic':
      return {
        label: 'valid heuristic',
        className: 'bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-100',
      }
    default:
      return {
        label: status ?? '—',
        className: 'bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200',
      }
  }
}