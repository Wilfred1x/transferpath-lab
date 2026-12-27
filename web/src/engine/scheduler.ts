import type { Course } from '../types/data'
import { buildAdjacency } from './prerequisiteGraph'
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

function finalizeSchedule(courses: Course[], result: Omit<ScheduleResult, 'feasibilityQualification' | 'unverifiedPrereqCourses' | 'unverifiedPrereqCourseCount'>): ScheduleResult {
  const ids = scheduledCourseIdsFromSchedule(result.terms)
  const q = qualifyScheduledCourses(courses, ids, result.feasible)
  return { ...result, ...q }
}

export function scheduleCourses(
  courses: Course[],
  courseIds: string[],
  options?: { maxCreditsPerTerm?: number; startTermIndex?: number },
): ScheduleResult {
  const maxCreditsPerTerm = options?.maxCreditsPerTerm ?? 15
  const startTermIndex = options?.startTermIndex ?? 0
  const coursesById = Object.fromEntries(courses.map((c) => [c.id, c]))
  const remaining = courseIds.filter((id) => coursesById[id])
  const adj = buildAdjacency(courses)
  const terms: ScheduleTerm[] = []
  let termIndex = startTermIndex
  const completed = new Set<string>()

  while (remaining.length) {
    const ready = remaining.filter((cid) => {
      const deps = adj.get(cid) ?? new Set()
      for (const d of deps) {
        if (!completed.has(d)) return false
      }
      return true
    })
    if (!ready.length) {
      return finalizeSchedule(courses, {
        feasible: false,
        terms,
        unscheduled: [...remaining],
        message: 'No courses ready; prerequisite deadlock or cycle.',
      })
    }
    ready.sort((a, b) => {
      const cr = coursesById[b]!.credits - coursesById[a]!.credits
      return cr !== 0 ? cr : a.localeCompare(b)
    })
    const termCourses: string[] = []
    let credits = 0
    for (const cid of ready) {
      const cr = coursesById[cid]!.credits
      if (termCourses.length && credits + cr > maxCreditsPerTerm) continue
      if (!termCourses.length && cr > maxCreditsPerTerm) {
        termCourses.push(cid)
        credits += cr
        break
      }
      if (credits + cr <= maxCreditsPerTerm) {
        termCourses.push(cid)
        credits += cr
      }
    }
    if (!termCourses.length) {
      const cid = ready[0]!
      termCourses.push(cid)
      credits = coursesById[cid]!.credits
    }
    for (const cid of termCourses) {
      const idx = remaining.indexOf(cid)
      if (idx >= 0) remaining.splice(idx, 1)
      completed.add(cid)
    }
    terms.push({ termIndex, courseIds: termCourses, credits })
    termIndex += 1
    if (termIndex - startTermIndex > 40) {
      return finalizeSchedule(courses, {
        feasible: false,
        terms,
        unscheduled: [...remaining],
        message: 'Exceeded term horizon.',
      })
    }
  }

  return finalizeSchedule(courses, {
    feasible: true,
    terms,
    unscheduled: [],
    message: null,
  })
}