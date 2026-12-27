import { CONDITIONAL_FEASIBILITY_LABEL, type FeasibilityQualification } from '../engine/scheduleQualification'

export function ScheduleFeasibilityBadge({
  qualification,
  unverifiedCount,
  compact,
}: {
  qualification: FeasibilityQualification
  unverifiedCount: number
  compact?: boolean
}) {
  if (qualification === 'infeasible') {
    return (
      <span className="inline-block rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-900 dark:bg-red-950 dark:text-red-100">
        Infeasible
      </span>
    )
  }
  if (qualification === 'conditional_on_available_data') {
    return (
      <span
        className="inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-950 dark:bg-amber-950 dark:text-amber-100"
        title={`${unverifiedCount} scheduled course(s) have unverified prerequisite data in the catalog.`}
      >
        {compact ? `Conditional (${unverifiedCount} unverified prereqs)` : CONDITIONAL_FEASIBILITY_LABEL}
      </span>
    )
  }
  return (
    <span className="inline-block rounded-full bg-teal-100 px-2 py-0.5 text-xs font-medium text-teal-900 dark:bg-teal-950 dark:text-teal-100">
      Verified feasible
    </span>
  )
}

export function conditionalFeasibilityNote(unverifiedCount: number): string {
  if (unverifiedCount <= 0) return ''
  return `${unverifiedCount} scheduled course(s) still require official BHCC catalog prerequisite confirmation before registering.`
}