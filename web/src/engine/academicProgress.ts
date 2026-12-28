/** Earned vs attempted credits and grade-aware requirement satisfaction. */

const GRADE_ORDER = ['W', 'F', 'D-', 'D', 'D+', 'C-', 'C', 'C+', 'B-', 'B', 'B+', 'A-', 'A', 'A+'] as const

export function normalizeGrade(grade: string | undefined | null): string {
  if (!grade) return ''
  const g = grade.trim().toUpperCase().replace(/\s/g, '')
  if (g === '' || g === 'IP' || g === 'IN_PROGRESS' || g === 'INPROGRESS') return 'IP'
  if (g === 'W' || g === 'WD' || g === 'WITHDRAW' || g === 'WITHDRAWN') return 'W'
  if (g === 'I' || g === 'INC' || g === 'INCOMPLETE') return 'I'
  const m = /^([A-F])([+-])?$/.exec(g)
  if (m) return `${m[1]}${m[2] ?? ''}`
  return g
}

function gradeIndex(grade: string): number {
  return GRADE_ORDER.indexOf(normalizeGrade(grade) as (typeof GRADE_ORDER)[number])
}

export function isWithdrawn(grade: string | undefined | null): boolean {
  return normalizeGrade(grade) === 'W'
}

export function isFailing(grade: string | undefined | null): boolean {
  return normalizeGrade(grade) === 'F'
}

export function isInProgress(grade: string | undefined | null): boolean {
  return normalizeGrade(grade) === 'IP'
}

export function isIncomplete(grade: string | undefined | null): boolean {
  return normalizeGrade(grade) === 'I'
}

export function gradePasses(grade: string | undefined | null, minGrade?: string | null): boolean {
  const g = normalizeGrade(grade)
  if (!g || g === 'W' || g === 'F' || g === 'IP' || g === 'I') return false
  if (minGrade) {
    const gi = gradeIndex(g)
    const mi = gradeIndex(minGrade)
    if (gi < 0 || mi < 0) return false
    return gi >= mi
  }
  const gi = gradeIndex(g)
  return gi >= gradeIndex('D')
}

export type CourseCreditFlags = {
  developmental?: boolean
  is_developmental?: boolean
  counts_toward_degree_credits?: boolean
  credits: number | null
}

export function courseCountsTowardDegree(course: CourseCreditFlags): boolean {
  if (course.developmental || course.is_developmental) return false
  if (course.counts_toward_degree_credits === false) return false
  return true
}

export function attemptStatus(grade: string | undefined | null, planned = false): string {
  if (planned) return 'planned'
  if (isInProgress(grade)) return 'in_progress'
  if (isIncomplete(grade)) return 'incomplete'
  if (isWithdrawn(grade)) return 'withdrawn'
  if (isFailing(grade)) return 'failed'
  if (grade && gradePasses(grade)) return 'completed'
  return 'in_progress'
}

export function resolveGradeAttempts(
  completedCourseIds: Set<string>,
  grades: Record<string, string>,
  attemptsByCourse?: Record<string, string[]>,
): Record<string, string> {
  const out: Record<string, string> = {}
  for (const cid of completedCourseIds) {
    const tries = attemptsByCourse?.[cid]?.slice() ?? (grades[cid] ? [grades[cid]] : [])
    if (tries.length === 0) continue
    const passing = tries.filter((t) => gradePasses(t))
    if (passing.length > 0) {
      out[cid] = passing.reduce((a, b) => (gradeIndex(a) >= gradeIndex(b) ? a : b))
    } else {
      out[cid] = tries[tries.length - 1]!
    }
  }
  return out
}

export function passingCompletedSet(
  completedCourseIds: Set<string>,
  grades: Record<string, string>,
  options?: {
    minGradeByCourse?: Record<string, string>
    attemptsByCourse?: Record<string, string[]>
  },
): Set<string> {
  const effective = resolveGradeAttempts(completedCourseIds, grades, options?.attemptsByCourse)
  const out = new Set<string>()
  for (const [cid, g] of Object.entries(effective)) {
    const mg = options?.minGradeByCourse?.[cid]
    if (gradePasses(g, mg)) out.add(cid)
  }
  return out
}

export function summarizeCredits(
  completedCourseIds: Set<string>,
  coursesById: Record<string, CourseCreditFlags>,
  grades: Record<string, string>,
  attemptsByCourse?: Record<string, string[]>,
): { creditsAttempted: number; creditsEarned: number; passingCourseCount: number } {
  const effective = resolveGradeAttempts(completedCourseIds, grades, attemptsByCourse)
  let attempted = 0
  let earned = 0
  for (const cid of completedCourseIds) {
    const course = coursesById[cid]
    if (!course || course.credits == null) continue
    const cr = course.credits
    attempted += cr
    const g = effective[cid] ?? grades[cid]
    if (gradePasses(g) && courseCountsTowardDegree(course)) earned += cr
  }
  return {
    creditsAttempted: attempted,
    creditsEarned: earned,
    passingCourseCount: passingCompletedSet(completedCourseIds, grades, { attemptsByCourse }).size,
  }
}