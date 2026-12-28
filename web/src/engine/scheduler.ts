import type { Course } from '../types/data'
import { gradePasses } from './academicProgress'
import { courseSatisfied, type StudentContext } from './prerequisiteAst'
import {
  qualifyScheduledCourses,
  scheduledCourseIdsFromSchedule,
  type FeasibilityQualification,
} from './scheduleQualification'

export interface ScheduleTerm {
  termIndex: number
  courseIds: string[]
  credits: number
}

export interface ScheduleResult {
  feasible: boolean
  terms: ScheduleTerm[]
  unscheduled: string[]
  message: string | null
  feasibilityQualification: FeasibilityQualification
  unverifiedPrereqCourses: string[]
  unverifiedPrereqCourseCount: number
}

function seedCompleted(
  completedCourseIds: string[] | undefined,
  completedGrades: Record<string, string> | undefined,
): { completed: Set<string>; grades: Record<string, string> } {
  const grades = { ...(completedGrades ?? {}) }
  const completed = new Set<string>()
  for (const cid of completedCourseIds ?? []) {
    if (!grades[cid]) grades[cid] = 'A'
    if (gradePasses(grades[cid])) completed.add(cid)
  }
  return { completed, grades }
}

function courseReady(
  course: Course,
  completed: Set<string>,
  grades: Record<string, string>,
  coursesMap: Record<string, Course>,
  placements?: Set<string>,
): boolean {
  const ctx: StudentContext = {
    completed: Object.fromEntries([...completed].map((id) => [id, grades[id] ?? 'A'])),
    placements: placements ?? new Set(),
  }
  return courseSatisfied(
    (course.prerequisites_ast ?? { kind: 'TRUE' }) as import('./prerequisiteAst').PrereqNode,
    ctx,
    coursesMap as Record<string, import('./prerequisiteAst').CourseRow>,
  )
}

function enforceCreditCap(result: Omit<ScheduleResult, 'feasibilityQualification' | 'unverifiedPrereqCourses' | 'unverifiedPrereqCourseCount'>, maxCreditsPerTerm: number) {
  for (const term of result.terms) {
    if (term.credits > maxCreditsPerTerm) {
      return {
        ...result,
        feasible: false,
        message: `Term ${term.termIndex} has ${term.credits} credits (limit ${maxCreditsPerTerm}).`,
      }
    }
  }
  return result
}

function finalizeSchedule(
  courses: Course[],
  result: Omit<ScheduleResult, 'feasibilityQualification' | 'unverifiedPrereqCourses' | 'unverifiedPrereqCourseCount'>,
  maxCreditsPerTerm: number,
): ScheduleResult {
  const capped = enforceCreditCap(result, maxCreditsPerTerm)
  const ids = scheduledCourseIdsFromSchedule(capped.terms)
  const q = qualifyScheduledCourses(courses, ids, capped.feasible)
  return { ...capped, ...q }
}

export function scheduleCourses(
  courses: Course[],
  courseIds: string[],
  options?: {
    maxCreditsPerTerm?: number
    startTermIndex?: number
    completedCourseIds?: string[]
    completedGrades?: Record<string, string>
    placements?: string[] | Set<string>
  },
): ScheduleResult {
  const maxCreditsPerTerm = options?.maxCreditsPerTerm ?? 15
  const startTermIndex = options?.startTermIndex ?? 0
  const coursesById = Object.fromEntries(courses.map((c) => [c.id, c]))
  const { completed, grades } = seedCompleted(options?.completedCourseIds, options?.completedGrades)
  const dedupedIds = [...new Set(courseIds)]
  const remaining = dedupedIds.filter((id) => coursesById[id] && !completed.has(id))
  const activePlacements = new Set(options?.placements ?? [])
  const terms: ScheduleTerm[] = []
  let termIndex = startTermIndex

  const unknownCredits = remaining.filter((cid) => coursesById[cid]!.credits == null)
  if (unknownCredits.length) {
    return finalizeSchedule(courses, {
      feasible: false,
      terms,
      unscheduled: [...remaining],
      message: 'Unverified course credits: ' + unknownCredits.map((cid) => coursesById[cid]!.code).join(', '),
    }, maxCreditsPerTerm)
  }

  while (remaining.length) {
    const ready = remaining.filter((cid) => courseReady(coursesById[cid]!, completed, grades, coursesById, activePlacements))
    if (!ready.length) {
      return finalizeSchedule(
        courses,
        {
          feasible: false,
          terms,
          unscheduled: [...remaining],
          message: 'No courses ready; prerequisite deadlock or cycle.',
        },
        maxCreditsPerTerm,
      )
    }
    ready.sort((a, b) => {
      const cr = coursesById[b]!.credits! - coursesById[a]!.credits!
      return cr !== 0 ? cr : a.localeCompare(b)
    })
    const termCourses: string[] = []
    let credits = 0
    for (const cid of ready) {
      const cr = coursesById[cid]!.credits!
      if (termCourses.length && credits + cr > maxCreditsPerTerm) continue
      if (!termCourses.length && cr > maxCreditsPerTerm) {
        return finalizeSchedule(
          courses,
          {
            feasible: false,
            terms,
            unscheduled: [...remaining],
            message: `Course ${coursesById[cid]!.code} requires ${cr} credits but max per term is ${maxCreditsPerTerm}.`,
          },
          maxCreditsPerTerm,
        )
      }
      if (credits + cr <= maxCreditsPerTerm) {
        termCourses.push(cid)
        credits += cr
      }
    }
    if (!termCourses.length) {
      const cid = ready[0]!
      const cr = coursesById[cid]!.credits!
      if (cr > maxCreditsPerTerm) {
        return finalizeSchedule(
          courses,
          {
            feasible: false,
            terms,
            unscheduled: [...remaining],
            message: `Course ${coursesById[cid]!.code} requires ${cr} credits but max per term is ${maxCreditsPerTerm}.`,
          },
          maxCreditsPerTerm,
        )
      }
      termCourses.push(cid)
      credits = cr
    }
    for (const cid of termCourses) {
      const idx = remaining.indexOf(cid)
      if (idx >= 0) remaining.splice(idx, 1)
      completed.add(cid)
      if (!gradePasses(grades[cid])) grades[cid] = 'A'
    }
    terms.push({ termIndex, courseIds: termCourses, credits })
    termIndex += 1
    if (termIndex - startTermIndex > 40) {
      return finalizeSchedule(
        courses,
        {
          feasible: false,
          terms,
          unscheduled: [...remaining],
          message: 'Exceeded term horizon.',
        },
        maxCreditsPerTerm,
      )
    }
  }

  return finalizeSchedule(
    courses,
    {
      feasible: true,
      terms,
      unscheduled: [],
      message: null,
    },
    maxCreditsPerTerm,
  )
}