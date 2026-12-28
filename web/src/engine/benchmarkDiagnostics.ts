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
  const n = catalogCourseCount ?? 344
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

/** Both baseline and optimizer term counts are feasible and plot-worthy (matches table formatters). */
export function benchmarkTermComparable(row: BenchmarkRow): boolean {
  if (isTermSentinel(row)) return false
  const status = row.scenario_status ?? ''
  if (status === 'infeasible' || status === 'incomplete_cutoff') return false
  if (row.baseline_feasible === false || row.advanced_feasible === false) return false
  if (row.baseline_terms == null || row.advanced_terms == null) return false
  return true
}

/** Valid paired term comparison only — never include partial baseline/optimizer availability. */
export function rowsForComparativeChart(rows: BenchmarkRow[]): BenchmarkRow[] {
  return rows.filter(benchmarkTermComparable)
}

/** Human-readable reason a scenario is omitted from the term-comparison chart. */
export function chartExclusionReason(row: BenchmarkRow): string {
  if (benchmarkTermComparable(row)) return ''
  if (row.scenario_status === 'infeasible') return 'infeasible (by design)'
  if (row.scenario_status === 'incomplete_cutoff') return 'incomplete cutoff (41-term horizon)'
  if (isTermSentinel(row)) return '41-term horizon sentinel'
  if (row.baseline_feasible === false && row.advanced_feasible === false) {
    return 'baseline and optimizer unavailable'
  }
  if (row.baseline_feasible === false) return 'baseline unavailable (optimizer may still appear in table only)'
  if (row.advanced_feasible === false) return 'optimizer unavailable'
  return 'excluded from term comparison'
}

/** Chart series point — numeric bars only when table formatters show N terms (never null as 0). */
export function toComparativeChartPoint(row: BenchmarkRow): {
  scenario_id: string
  label: string
  baseline_terms: number
  advanced_terms: number
} {
  return {
    scenario_id: row.scenario_id,
    label: row.scenario_id.replace(/^syn-/, ''),
    baseline_terms: row.baseline_terms,
    advanced_terms: row.advanced_terms,
  }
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