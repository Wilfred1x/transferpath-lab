import type { Course } from '../types/data'

export type PrerequisiteStatus = 'verified' | 'verified_none' | 'unverified_missing'

export function prerequisiteStatusLabel(status: PrerequisiteStatus | string | undefined): string {
  switch (status) {
    case 'verified':
      return 'Prerequisites verified (public source)'
    case 'verified_none':
      return 'No prerequisites (verified)'
    case 'unverified_missing':
      return 'Prerequisite data unverified — confirm in official BHCC catalog'
    default:
      return 'Prerequisite data unverified — confirm in official BHCC catalog'
  }
}

export function prerequisiteStatusCounts(courses: Course[]): Record<PrerequisiteStatus, number> {
  const counts: Record<PrerequisiteStatus, number> = {
    verified: 0,
    verified_none: 0,
    unverified_missing: 0,
  }
  for (const c of courses) {
    const st = (c.prerequisite_status ?? 'unverified_missing') as PrerequisiteStatus
    if (st in counts) counts[st] += 1
    else counts.unverified_missing += 1
  }
  return counts
}

export function coursesByPrerequisiteStatus(courses: Course[], status: PrerequisiteStatus): Course[] {
  return courses.filter((c) => (c.prerequisite_status ?? 'unverified_missing') === status)
}