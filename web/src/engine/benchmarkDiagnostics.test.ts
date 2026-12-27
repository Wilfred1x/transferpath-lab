import { describe, expect, it } from 'vitest'
import benchmarkRows from '../../public/data/research/benchmark_results.json'
import {
  isTermSentinel,
  rowsForComparativeChart,
  type BenchmarkRow,
} from './benchmarkDiagnostics'

describe('rowsForComparativeChart', () => {
  const rows = benchmarkRows.rows as BenchmarkRow[]

  it('excludes syn-infeasible-plan from comparative chart series', () => {
    const chart = rowsForComparativeChart(rows)
    expect(chart.some((r) => r.scenario_id === 'syn-infeasible-plan')).toBe(false)
    expect(rows.some((r) => r.scenario_id === 'syn-infeasible-plan')).toBe(true)
  })

  it('excludes infeasible and incomplete_cutoff statuses', () => {
    const chart = rowsForComparativeChart(rows)
    for (const r of chart) {
      expect(r.scenario_status).not.toBe('infeasible')
      expect(r.scenario_status).not.toBe('incomplete_cutoff')
      expect(isTermSentinel(r)).toBe(false)
    }
  })
})