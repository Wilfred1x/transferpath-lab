import { describe, expect, it } from 'vitest'
import { formatBaselineResults, formatOptimizerResults } from './benchmarkDiagnostics'

describe('benchmark result formatters', () => {
  it('labels infeasible and unavailable optimizer states', () => {
    expect(formatOptimizerResults({ scenario_id: 'x', archetype: 't', baseline_terms: 0, advanced_terms: 0, scenario_status: 'infeasible' })).toBe('infeasible')
    expect(
      formatOptimizerResults({
        scenario_id: 'x',
        archetype: 't',
        baseline_terms: 4,
        advanced_terms: 0,
        advanced_feasible: false,
      }),
    ).toBe('unavailable')
    expect(
      formatOptimizerResults({
        scenario_id: 'x',
        archetype: 't',
        baseline_terms: 4,
        advanced_terms: 3,
        advanced_feasible: true,
      }),
    ).toBe('3 terms')
  })

  it('formats baseline unavailable when not feasible', () => {
    expect(
      formatBaselineResults({
        scenario_id: 'syn-university-comparison',
        archetype: 't',
        baseline_terms: 0,
        advanced_terms: 1,
        baseline_feasible: false,
      }),
    ).toBe('unavailable')
  })
})