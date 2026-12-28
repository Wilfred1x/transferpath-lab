import { describe, expect, it } from 'vitest'
import { runDegreeAudit } from './degreeAudit'
import { scheduleCourses } from './scheduler'
import { transferChecklistForDestination } from '../lib/transferChecklistDefaults'
import courses from '../../public/data/course_catalogs/bhcc.json'

const bhccCourses = (courses as { courses: import('../types/data').Course[] }).courses

describe('v1.3.3 stabilization', () => {
  it('biology demo earns 8 credits without pathway-specific mapping', () => {
    const audit = runDegreeAudit({
      completedCourseIds: new Set(['bhcc:BIO195', 'bhcc:CHM201']),
      grades: { 'bhcc:BIO195': 'A-', 'bhcc:CHM201': 'B+' },
      pathwayDocumentId: null,
      equivalencies: [],
      courses: bhccCourses,
    })
    expect(audit.totalCreditsCompleted).toBe(8)
  })

  it('scheduler seeds completed courses to avoid false prereq deadlock', () => {
    const ids = bhccCourses.filter((c) => c.code.startsWith('MAT 28')).map((c) => c.id)
    const sched = scheduleCourses(bhccCourses, ids, {
      maxCreditsPerTerm: 12,
      completedCourseIds: ['bhcc:MAT281'],
      completedGrades: { 'bhcc:MAT281': 'A' },
    })
    expect(sched.feasible).toBe(true)
    for (const term of sched.terms) {
      expect(term.credits).toBeLessThanOrEqual(12)
    }
  })

  it('MIT destination checklist does not mention MassTransfer GPA', () => {
    const items = transferChecklistForDestination('mit')
    const joined = items.join(' ').toLowerCase()
    expect(joined).not.toContain('masstransfer gpa')
    expect(joined).toContain('course-by-course')
  })
})