import { describe, expect, it } from 'vitest'
import { validateSemesterPlan } from './planValidation'
import type { Course } from '../types/data'

const prov: Course['provenance'] = {
  source_institution: 'test',
  source_url: 'https://example.com',
  publication_date: null,
  retrieval_date: '2026-12-27',
  catalog_year: null,
  effective_date: null,
  record_version: '1',
  verification_status: 'verified',
  known_limitations: [],
  collection_method: 'test',
}

const courses: Course[] = [
  {
    id: 'a',
    institution_id: 'bhcc',
    code: 'MAT-101',
    title: 'A',
    credits: 3,
    college_level: true,
    prerequisites_ast: { kind: 'NONE' },
    provenance: prov,
  },
  {
    id: 'b',
    institution_id: 'bhcc',
    code: 'MAT-102',
    title: 'B',
    credits: 3,
    college_level: true,
    prerequisites_ast: { kind: 'COURSE', course_id: 'a' },
    provenance: prov,
  },
]

describe('validateSemesterPlan', () => {
  it('flags prerequisite violations', () => {
    const r = validateSemesterPlan(courses, new Set(), [['b'], ['a']], 15)
    expect(r.valid).toBe(false)
    expect(r.issues.some((i) => i.message.includes('Prerequisite'))).toBe(true)
  })

  it('passes when prerequisites ordered', () => {
    const r = validateSemesterPlan(courses, new Set(), [['a'], ['b']], 15)
    expect(r.valid).toBe(true)
  })

  it('flags credit overage', () => {
    const heavy: Course[] = [
      ...courses,
      {
        ...courses[0]!,
        id: 'c',
        code: 'MAT-103',
        credits: 10,
        prerequisites_ast: { kind: 'NONE' },
      },
    ]
    const r = validateSemesterPlan(heavy, new Set(), [['a', 'c']], 12)
    expect(r.valid).toBe(false)
  })
})