import { describe, expect, it } from 'vitest'
import { isTermSentinel, rowsForComparison, TERM_SENTINEL_THRESHOLD } from './benchmarkDiagnostics'

describe('benchmarkDiagnostics', () => {
  it('flags 41-term sentinel runs', () => {
    expect(
      isTermSentinel({ scenario_id: 'x', archetype: 't', baseline_terms: TERM_SENTINEL_THRESHOLD, advanced_terms: 5 }),
    ).toBe(true)
  })

  it('excludes sentinels from comparison rows', () => {
    const rows = [
      { scenario_id: 'ok', archetype: 'a', baseline_terms: 5, advanced_terms: 4 },
      { scenario_id: 'bad', archetype: 'b', baseline_terms: 41, advanced_terms: 41 },
    ]
    expect(rowsForComparison(rows)).toHaveLength(1)
    expect(rowsForComparison(rows)[0]!.scenario_id).toBe('ok')
  })
})