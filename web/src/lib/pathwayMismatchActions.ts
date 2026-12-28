import type { AcademicProfile } from '../types/data'

export function applySwitchDestinationToPathway(
  profile: AcademicProfile,
  pathwayDestinationInstitutionId: string | null,
): AcademicProfile {
  if (!pathwayDestinationInstitutionId) return profile
  return { ...profile, destinationInstitutionId: pathwayDestinationInstitutionId }
}

export function applyClearIncompatiblePathway(profile: AcademicProfile): AcademicProfile {
  return { ...profile, pathwayId: null }
}