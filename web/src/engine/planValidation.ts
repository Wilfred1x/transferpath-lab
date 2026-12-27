import type { Course } from '../types/data'
import { buildAdjacency } from './prerequisiteGraph'
import {
  qualifyScheduledCourses,
  scheduledCourseIdsFromTerms,
  type FeasibilityQualification,
} from './scheduleQualification'

export interface PlanIssue {
  courseId: string
  termIndex: number
  code: string
  message: string
  severity: 'error' | 'warning'
}

export interface PlanValidationResult {
  valid: boolean
  issues: PlanIssue[]
  totalCreditsByTerm: number[]
  feasibilityQualification: FeasibilityQualification
  unverifiedPrereqCourses: string[]
  unverifiedPrereqCourseCount: number
}

export function validateSemesterPlan(
  courses: Course[],
  completedCourseIds: Set<string>,
  termCourseIds: string[][],
  maxCreditsPerTerm: number,
): PlanValidationResult {
  const coursesById = Object.fromEntries(courses.map((c) => [c.id, c]))
  const adj = buildAdjacency(courses)
  const issues: PlanIssue[] = []
  const seenBefore = new Set(completedCourseIds)
  const totalCreditsByTerm: number[] = []

  for (let ti = 0; ti < termCourseIds.length; ti++) {
    const term = termCourseIds[ti] ?? []
    let credits = 0
    const inTerm = new Set<string>()
    for (const cid of term) {
      const course = coursesById[cid]
      if (!course) {
        issues.push({
          courseId: cid,
          termIndex: ti,
          code: cid,
          message: 'Unknown course id in plan.',
          severity: 'error',
        })
        continue
      }
      if (inTerm.has(cid)) {
        issues.push({
          courseId: cid,
          termIndex: ti,
          code: course.code,
          message: 'Duplicate course in the same term.',
          severity: 'error',
        })
      }
      inTerm.add(cid)
      if (completedCourseIds.has(cid)) {
        issues.push({
          courseId: cid,
          termIndex: ti,
          code: course.code,
          message: 'Course already marked completed; remove from future plan.',
          severity: 'warning',
        })
      }
      const deps = adj.get(cid) ?? new Set()
      for (const dep of deps) {
        if (!seenBefore.has(dep)) {
          const depCourse = coursesById[dep]
          issues.push({
            courseId: cid,
            termIndex: ti,
            code: course.code,
            message: `Prerequisite ${depCourse?.code ?? dep} not satisfied before this term.`,
            severity: 'error',
          })
        }
      }
      credits += course.credits
    }
    totalCreditsByTerm.push(credits)
    if (credits > maxCreditsPerTerm) {
      issues.push({
        courseId: term[0] ?? 'term',
        termIndex: ti,
        code: 'TERM',
        message: `Term credits ${credits} exceed limit ${maxCreditsPerTerm}.`,
        severity: 'error',
      })
    }
    for (const cid of term) seenBefore.add(cid)
  }

  const valid = !issues.some((i) => i.severity === 'error')
  const scheduled = scheduledCourseIdsFromTerms(termCourseIds)
  const q = qualifyScheduledCourses(courses, scheduled, valid)
  return { valid, issues, totalCreditsByTerm, ...q }
}