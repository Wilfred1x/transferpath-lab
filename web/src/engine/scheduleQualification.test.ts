import { describe, expect, it } from 'vitest'
import catalog from '../../public/data/course_catalogs/bhcc.json'
import type { Course } from '../types/data'
import { scheduleCourses } from './scheduler'
import { validateSemesterPlan } from './planValidation'

describe('schedule feasibility qualification', () => {
  const courses = catalog.courses as Course[]
  const unverified = courses.filter((c) => c.prerequisite_status === 'unverified_missing').slice(0, 6)

  it('scheduler marks conditional_on_available_data when unverified courses scheduled', () => {
    if (unverified.length < 2) return
    const sched = scheduleCourses(courses, unverified.map((c) => c.id), {
      maxCreditsPerTerm: 15,
    })
    expect(sched.feasible).toBe(true)
    expect(sched.feasibilityQualification).toBe('conditional_on_available_data')
    expect(sched.unverifiedPrereqCourseCount).toBeGreaterThan(0)
    expect(sched.feasibilityQualification).not.toBe('verified_feasible')
  })

  it('plan validation never reports verified_feasible when plan includes unverified_missing', () => {
    if (unverified.length < 1) return
    const r = validateSemesterPlan(
      courses,
      new Set(),
      unverified.slice(0, 1).map((c) => [c.id]),
      15,
    )
    if (r.valid) {
      expect(r.feasibilityQualification).toBe('conditional_on_available_data')
    }
  })
})