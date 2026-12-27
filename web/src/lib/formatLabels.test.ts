import { describe, expect, it } from 'vitest'
import { formatClassification, formatScheduleTerms, pluralize } from './formatLabels'

describe('formatLabels', () => {
  it('formats classifications', () => {
    expect(formatClassification('verified_direct')).toBe('Verified direct equivalency')
  })

  it('pluralizes terms', () => {
    expect(pluralize(1, 'term')).toBe('1 term')
    expect(pluralize(2, 'term')).toBe('2 terms')
    expect(formatScheduleTerms(1)).toBe('1 term @ max 15 credits')
    expect(formatScheduleTerms(2)).toBe('2 terms @ max 15 credits')
  })
})