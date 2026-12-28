import type { Institution } from '../types/data'

export function PathwayMismatchBanner({
  compatibility,
  destination,
  pathwayDestination,
  onSwitchDestinationToPathway,
  onClearPathway,
}: {
  compatibility: {
    compatible: boolean
    reason: string | null
    pathwayDestinationInstitutionId: string | null
  }
  destination: Institution | null
  pathwayDestination: Institution | null
  onSwitchDestinationToPathway?: () => void
  onClearPathway?: () => void
}) {
  if (compatibility.compatible && compatibility.reason !== 'destination_not_selected') return null
  if (compatibility.compatible && compatibility.reason === 'destination_not_selected') return null

  const canSwitch =
    Boolean(onSwitchDestinationToPathway) && Boolean(compatibility.pathwayDestinationInstitutionId)
  const canClear = Boolean(onClearPathway) && Boolean(compatibility.reason === 'destination_pathway_mismatch')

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
      {(canSwitch || canClear) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {canSwitch ? (
            <button
              type="button"
              className="tpl-btn-primary text-sm"
              onClick={onSwitchDestinationToPathway}
            >
              Switch destination to match pathway
            </button>
          ) : null}
          {canClear ? (
            <button type="button" className="tpl-btn-secondary text-sm" onClick={onClearPathway}>
              Clear incompatible pathway
            </button>
          ) : null}
        </div>
      )}
    </div>
  )
}