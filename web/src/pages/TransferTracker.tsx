import { DataGate } from '../components/DataGate'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { useProfile } from '../context/ProfileContext'
import { runDegreeAudit } from '../engine/degreeAudit'
import { filterEquivalencies } from '../engine/equivalencies'

export function TransferTracker() {
  const { activeProfile } = useProfile()

  return (
    <DataGate>
      {(data) => {
        const destId = activeProfile?.destinationInstitutionId
        const dest = destId ? data.institutions.find((i) => i.id === destId) : null
        const audit = activeProfile
          ? runDegreeAudit({
              completedCourseIds: new Set(activeProfile.completedCourseIds),
              grades: activeProfile.grades,
              pathwayDocumentId: activeProfile.pathwayId,
              equivalencies: data.equivalencies,
              courses: data.courses,
              pathwayRequirements: data.pathwayRequirements,
            })
          : null

        const transferReady = audit
          ? audit.transferCreditRows.filter((r) => r.completed && r.classification === 'verified_direct')
          : []

        const pendingReview = destId
          ? filterEquivalencies(data.equivalencies, { destinationInstitutionId: destId })
          : []

        return (
          <>
            <PageHeader
              title="Transfer Tracker"
              description="Track completed courses with verified MassTransfer rows versus items needing institutional review."
            />
            {!activeProfile ? (
              <p className="text-sm">Load a profile from Getting Started or Dashboard.</p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                <Card title="Destination">
                  <p className="text-sm font-medium">{dest?.name ?? 'Not set'}</p>
                  <p className="mt-2 text-sm text-zinc-600">
                    Verified-direct rows completed: {transferReady.length}
                  </p>
                </Card>
                <Card title="Remaining map courses">
                  <p className="text-2xl font-semibold">{audit?.remainingCourseIds.length ?? 0}</p>
                </Card>
              </div>
            )}
            {dest?.course_equivalency_default_classification ? (
              <Card title="Private / limited public equivalency" className="mt-4">
                <p className="text-sm">
                  Default classification for {dest.name}: {dest.course_equivalency_default_classification}
                </p>
              </Card>
            ) : null}
            {pendingReview.length > 0 && destId !== 'bhcc' ? (
              <p className="mt-4 text-xs text-zinc-500">
                {pendingReview.length} rows tagged to destination id in dataset (many maps use &quot;unknown&quot; institution id).
              </p>
            ) : null}
          </>
        )
      }}
    </DataGate>
  )
}