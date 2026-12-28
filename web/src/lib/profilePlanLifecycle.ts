import type { AcademicProfile, Course, PreviousPlanDraft } from '../types/data'
import { validateSemesterPlan } from '../engine/planValidation'
import { passingCompletedSet } from '../engine/academicProgress'

export function profilePlanNeedsArchive(prev: AcademicProfile, next: AcademicProfile): boolean {
  if (!prev.plannedTerms?.length) return false
  return (
    prev.pathwayId !== next.pathwayId ||
    prev.destinationInstitutionId !== next.destinationInstitutionId ||
    prev.completedCourseIds.join('|') !== next.completedCourseIds.join('|') ||
    JSON.stringify(prev.grades) !== JSON.stringify(next.grades)
  )
}

export function archivePlanIfInvalid(
  profile: AcademicProfile,
  courses: Course[],
  reason: string,
): AcademicProfile {
  if (!profile.plannedTerms?.length) return profile
  const passing = passingCompletedSet(new Set(profile.completedCourseIds), profile.grades, {
    attemptsByCourse: profile.gradeAttemptsByCourse,
  })
  const maxCredits = profile.maxCreditsPerTerm ?? 15
  const validation = validateSemesterPlan(
    courses,
    passing,
    profile.plannedTerms.map((t) => t.courseIds),
    maxCredits,
  )
  if (validation.valid) return profile
  const draft: PreviousPlanDraft = {
    savedAt: new Date().toISOString(),
    label: 'Previous draft',
    plannedTerms: profile.plannedTerms,
    reason,
  }
  return {
    ...profile,
    plannedTerms: [],
    previousPlanDraft: draft,
  }
}

export function applyProfilePlanLifecycle(
  previous: AcademicProfile | null,
  next: AcademicProfile,
  courses: Course[],
): AcademicProfile {
  if (!previous || previous.id !== next.id) return next
  if (!profilePlanNeedsArchive(previous, next)) return next
  const reason = 'Your academic record or pathway selection changed; the saved semester plan may no longer be valid.'
  return archivePlanIfInvalid({ ...next, plannedTerms: previous.plannedTerms }, courses, reason)
}