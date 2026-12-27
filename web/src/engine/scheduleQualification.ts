import type { Course } from '../types/data'

export type FeasibilityQualification =
  | 'verified_feasible'
  | 'conditional_on_available_data'
  | 'infeasible'

export const CONDITIONAL_FEASIBILITY_LABEL =
  'Conditionally Feasible (Subject to Unverified Prerequisites)'

export function scheduledCourseIdsFromTerms(termCourseIds: string[][]): string[] {
  return termCourseIds.flat()
}

export function scheduledCourseIdsFromSchedule(terms: { courseIds: string[] }[]): string[] {
  return terms.flatMap((t) => t.courseIds)
}

export function unverifiedPrereqCourseIds(courses: Course[], courseIds: string[]): string[] {
  const byId = Object.fromEntries(courses.map((c) => [c.id, c]))
  return courseIds.filter((id) => byId[id]?.prerequisite_status === 'unverified_missing')
}

export function qualifyScheduledCourses(
  courses: Course[],
  scheduledIds: string[],
  feasible: boolean,
): {
  feasibilityQualification: FeasibilityQualification
  unverifiedPrereqCourses: string[]
  unverifiedPrereqCourseCount: number
} {
  if (!feasible) {
    return {
      feasibilityQualification: 'infeasible',
      unverifiedPrereqCourses: [],
      unverifiedPrereqCourseCount: 0,
    }
  }
  const unverified = unverifiedPrereqCourseIds(courses, scheduledIds)
  return {
    feasibilityQualification: unverified.length ? 'conditional_on_available_data' : 'verified_feasible',
    unverifiedPrereqCourses: unverified,
    unverifiedPrereqCourseCount: unverified.length,
  }
}