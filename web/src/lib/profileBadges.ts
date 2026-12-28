import type { AcademicProfile } from '../types/data'

export function profileKindLabel(profile: AcademicProfile | null | undefined): 'Personal' | 'Synthetic demo' | null {
  if (!profile) return null
  return profile.synthetic ? 'Synthetic demo' : 'Personal'
}

export function profileKindBadgeClass(synthetic: boolean): string {
  return synthetic
    ? 'rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-900 dark:bg-amber-950/50 dark:text-amber-200'
    : 'rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-teal-900 dark:bg-teal-950/50 dark:text-teal-200'
}