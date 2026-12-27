import type { Course } from '../types/data'
import { scheduleCourses } from './scheduler'

export type OptimizerResult = {
  feasible: boolean
  terms: Array<{ termIndex: number; courseIds: string[]; credits: number }>
  optimal: boolean
  method: string
  optimalityLabel: string
}

/** Bounded search fallback — honest heuristic label (no external MILP in browser). */
export function optimizeSchedule(
  courses: Course[],
  courseIds: string[],
  options: { maxTerms?: number; maxCreditsPerTerm?: number } = {},
): OptimizerResult {
  const maxTerms = options.maxTerms ?? 10
  const maxCreditsPerTerm = options.maxCreditsPerTerm ?? 15
  const best = scheduleCourses(courses, courseIds, { maxCreditsPerTerm })
  let terms = best.terms.map((t) => ({
    termIndex: t.termIndex,
    courseIds: t.courseIds,
    credits: t.credits,
  }))

  // Local improvement: try merging later terms upward when credits allow (bounded passes)
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 1; i < terms.length; i++) {
      const prev = terms[i - 1]
      const cur = terms[i]
      if (prev.credits + cur.credits <= maxCreditsPerTerm) {
        prev.courseIds.push(...cur.courseIds)
        prev.credits += cur.credits
        terms.splice(i, 1)
        i -= 1
      }
    }
  }

  if (terms.length > maxTerms) {
    return {
      feasible: false,
      terms: terms.slice(0, maxTerms),
      optimal: false,
      method: 'bounded_heuristic',
      optimalityLabel: 'Heuristic browser fallback; not MILP-optimal',
    }
  }

  return {
    feasible: best.feasible,
    terms,
    optimal: false,
    method: 'bounded_heuristic',
    optimalityLabel: 'Heuristic under documented assumptions (browser MILP not used)',
  }
}