import type { Institution } from '../types/data'

export function PathwayMismatchBanner({
  compatibility,
  destination,
  pathwayDestination,
}: {
  compatibility: {
    compatible: boolean
    reason: string | null
    pathwayDestinationInstitutionId: string | null
  }
  destination: Institution | null
  pathwayDestination: Institution | null
}) {
  if (compatibility.compatible && compatibility.reason !== 'destination_not_selected') return null
  if (compatibility.compatible && compatibility.reason === 'destination_not_selected') return null

  return (
    <div
      role="alert"
      className="mb-4 rounded-lg border border-amber-600 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-500 dark:bg-amber-950/40 dark:text-amber-100"
    >
      <p className="font-semibold">Destination and pathway map do not match</p>
      <p className="mt-2">
        Selected destination: <strong>{destination?.name ?? '—'}</strong>. Pathway map targets:{' '}
        <strong>{pathwayDestination?.name ?? compatibility.pathwayDestinationInstitutionId ?? '—'}</strong>.
      </p>
      <p className="mt-2">
        MassTransfer direct equivalencies and eligibility estimates are suppressed. Treat transfer credit as{' '}
        <em>institutional review required</em> until advisors confirm course-by-course evaluation.
      </p>
    </div>
  )
}