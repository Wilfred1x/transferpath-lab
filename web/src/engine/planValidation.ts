import type { Course } from '../types/data'
import { courseSatisfied, type StudentContext } from './prerequisiteAst'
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
  const issues: PlanIssue[] = []
  const seenBefore = new Set(completedCourseIds)
  const gradesSoFar: Record<string, string> = Object.fromEntries(
    [...completedCourseIds].map((id) => [id, 'A']),
  )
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
      const ctx: StudentContext = {
        completed: Object.fromEntries([...seenBefore].map((id) => [id, gradesSoFar[id] ?? 'A'])),
        placements: new Set(),
      }
      if (
        !courseSatisfied(
          (course.prerequisites_ast ?? { kind: 'TRUE' }) as import('./prerequisiteAst').PrereqNode,
          ctx,
          coursesById as Record<string, import('./prerequisiteAst').CourseRow>,
        )
      ) {
        issues.push({
          courseId: cid,
          termIndex: ti,
          code: course.code,
          message: `Prerequisites for ${course.code} are not satisfied before this term.`,
          severity: 'error',
        })
      }
      if (course.credits == null) {
        issues.push({
          courseId: cid, termIndex: ti, code: course.code,
          message: 'Course credits are unverified; confirm with BHCC before planning.',
          severity: 'error',
        })
      } else {
        credits += course.credits
      }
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
    for (const cid of term) {
      seenBefore.add(cid)
      gradesSoFar[cid] = 'A'
    }
  }

  const valid = !issues.some((i) => i.severity === 'error')
  const scheduled = scheduledCourseIdsFromTerms(termCourseIds)
  const q = qualifyScheduledCourses(courses, scheduled, valid)
  return { valid, issues, totalCreditsByTerm, ...q }
}