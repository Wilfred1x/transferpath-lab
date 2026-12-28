import { describe, expect, it } from 'vitest'
import { prerequisiteStatusCounts, prerequisiteStatusLabel } from './prerequisiteStatus'
import type { Course } from '../types/data'

function row(status: Course['prerequisite_status']): Course {
  return {
    id: 'x',
    institution_id: 'bhcc',
    code: 'TST101',
    title: 'Test',
    credits: 3,
    college_level: true,
    prerequisites_ast: { kind: 'TRUE' },
    prerequisite_status: status,
    provenance: {
      source_institution: 'x',
      source_url: 'https://example.edu',
      publication_date: null,
      retrieval_date: '2026-12-27',
      catalog_year: null,
      effective_date: null,
      record_version: '1',
      verification_status: 'verified',
      known_limitations: [],
      collection_method: 'test',
    },
  }
}

describe('prerequisiteStatus', () => {
  it('labels verified_none distinctly from unverified_missing', () => {
    expect(prerequisiteStatusLabel('verified_none')).toContain('No prerequisites (verified)')
    expect(prerequisiteStatusLabel('unverified_missing')).toBe('Prerequisite Information Not Verified')
    expect(prerequisiteStatusLabel('unverified_missing')).not.toContain('No prerequisites')
  })

  it('counts by status', () => {
    const counts = prerequisiteStatusCounts([
      row('verified'),
      row('verified_none'),
      row('unverified_missing'),
      row('unverified_missing'),
    ])
    expect(counts).toEqual({ verified: 1, verified_none: 1, unverified_missing: 2 })
  })
})