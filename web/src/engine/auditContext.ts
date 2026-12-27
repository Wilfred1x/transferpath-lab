import type { AppDatasets } from '../hooks/useDataLoader'
import type { AcademicProfile } from '../types/data'

export function degreeAuditInput(data: AppDatasets, profile: AcademicProfile) {
  const destinationInstitution =
    data.institutions.find((i) => i.id === profile.destinationInstitutionId) ?? null
  return {
    completedCourseIds: new Set(profile.completedCourseIds),
    grades: profile.grades,
    pathwayDocumentId: profile.pathwayId,
    equivalencies: data.equivalencies,
    courses: data.courses,
    pathwayRequirements: data.pathwayRequirements,
    destinationInstitutionId: profile.destinationInstitutionId,
    destinationInstitution,
    pathways: data.pathways,
    gradeAttemptsByCourse: profile.gradeAttemptsByCourse,
  }
}