import { describe, expect, it } from 'vitest'
import catalog from '../../public/data/course_catalogs/bhcc.json'
import type { Course } from '../types/data'
import { detectPrerequisiteCycles } from './prerequisiteGraph'
import { scheduleCourses } from './scheduler'

describe('engine smoke / parity anchors', () => {
  const courses = catalog.courses as Course[]

  it('detects no cycles in published BHCC catalog', () => {
    expect(detectPrerequisiteCycles(courses)).toEqual([])
  })

  it('schedules MAT subset feasibly', () => {
    const matIds = courses.filter((c) => c.code.startsWith('MAT')).map((c) => c.id)
    const blocked = scheduleCourses(courses, matIds, { maxCreditsPerTerm: 12 })
    expect(blocked.feasible).toBe(false)
    // MAT-097 now requires the MAT-093 gateway (or qualifying placement).
    const result = scheduleCourses(courses, matIds, {
      maxCreditsPerTerm: 12, completedCourseIds: ['bhcc:MAT093'],
    })
    expect(result.feasible).toBe(true)
  })
})