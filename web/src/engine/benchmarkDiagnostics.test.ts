import { describe, expect, it } from 'vitest'
import benchmarkRows from '../../public/data/research/benchmark_results.json'
import {
  chartExclusionReason,
  formatBaselineResults,
  formatOptimizerResults,
  isTermSentinel,
  rowsForComparativeChart,
  toComparativeChartPoint,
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

  it('excludes partial baseline/optimizer availability (e.g. university-comparison)', () => {
    const u = rows.find((r) => r.scenario_id === 'syn-university-comparison')!
    expect(u.baseline_feasible).toBe(false)
    expect(formatBaselineResults(u)).toBe('unavailable')
    const chart = rowsForComparativeChart(rows)
    expect(chart.some((r) => r.scenario_id === 'syn-university-comparison')).toBe(false)
    expect(chartExclusionReason(u)).toMatch(/baseline unavailable/i)
  })

  it('chart bars match table formatters for every included scenario', () => {
    const chart = rowsForComparativeChart(rows)
    for (const r of chart) {
      expect(formatBaselineResults(r)).toBe(`${r.baseline_terms} terms`)
      expect(formatOptimizerResults(r)).toBe(`${r.advanced_terms} terms`)
      const pt = toComparativeChartPoint(r)
      expect(pt.baseline_terms).toBe(r.baseline_terms)
      expect(pt.advanced_terms).toBe(r.advanced_terms)
      expect(pt.baseline_terms).not.toBe(0)
    }
  })

  it('never plots excluded rows as zero-width valid data', () => {
    const chartIds = new Set(rowsForComparativeChart(rows).map((r) => r.scenario_id))
    for (const r of rows) {
      if (chartIds.has(r.scenario_id)) continue
      if (formatBaselineResults(r) === 'unavailable' || formatOptimizerResults(r) === 'unavailable') {
        expect(chartIds.has(r.scenario_id)).toBe(false)
      }
    }
  })
})