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
  const n = catalogCourseCount ?? 330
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