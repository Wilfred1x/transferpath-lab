import { describe, expect, it } from 'vitest'
import report from '../public/data/processed/data_quality_report.json'

describe('data quality report v1.1.1', () => {
  it('separates schema validity from completeness warnings', () => {
    expect(report.schema_valid).toBe(true)
    expect(report.schema?.error_count).toBe(0)
    expect(report.completeness?.warning_count).toBeGreaterThan(0)
    expect(
      report.completeness?.warnings?.some((w: string) =>
        /2\/344 courses are unverified_missing/i.test(w),
      ),
    ).toBe(true)
  })
})