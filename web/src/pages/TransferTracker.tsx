import { useEffect, useState } from 'react'
import { DataGate } from '../components/DataGate'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { RequirementGroupsPanel } from '../components/RequirementGroupsPanel'
import { useProfile } from '../hooks/useProfile'
import { runDegreeAudit } from '../engine/degreeAudit'
import { passingCompletedSet } from '../engine/academicProgress'
import { degreeAuditInput } from '../engine/auditContext'
import { PathwayMismatchBanner } from '../components/PathwayMismatchBanner'
import { filterEquivalencies } from '../engine/equivalencies'
import { resolveEquivalencyPathwayId } from '../engine/degreeAudit'
import { loadTransferChecklist, saveTransferChecklist } from '../lib/transferChecklist'
import { transferChecklistForDestination } from '../lib/transferChecklistDefaults'
import { applyClearIncompatiblePathway, applySwitchDestinationToPathway } from '../lib/pathwayMismatchActions'

export function TransferTracker() {
  const { activeProfile, upsertProfile } = useProfile()
  const [checklist, setChecklist] = useState<Record<string, boolean>>({})

  const profileId = activeProfile?.id ?? null
  useEffect(() => {
    if (!profileId) return
    const timer = window.setTimeout(() => {
      setChecklist(loadTransferChecklist(profileId))
    }, 0)
    return () => window.clearTimeout(timer)
  }, [profileId])

  const persistChecklist = (next: Record<string, boolean>) => {
    setChecklist(next)
    if (activeProfile) saveTransferChecklist(activeProfile.id, next)
  }

  return (
    <DataGate>
      {(data) => {
        const destId = activeProfile?.destinationInstitutionId
        const dest = destId ? data.institutions.find((i) => i.id === destId) : null
        const checklistItems = transferChecklistForDestination(destId)
        const audit = activeProfile ? runDegreeAudit(degreeAuditInput(data, activeProfile)) : null

        const transferReady = audit
          ? audit.transferCreditRows.filter((r) => r.completed && r.classification === 'verified_direct')
          : []

        const pendingReview = destId
          ? filterEquivalencies(data.equivalencies, { destinationInstitutionId: destId })
          : []

        const passingCompleted = activeProfile
          ? passingCompletedSet(
              new Set(activeProfile.completedCourseIds),
              activeProfile.grades,
              { attemptsByCourse: activeProfile?.gradeAttemptsByCourse },
            )
          : new Set<string>()
        const incompatible = Boolean(
          audit &&
            activeProfile?.pathwayId &&
            (!audit.destinationPathwayCompatibility.compatible || audit.equivalencySuppressed),
        )
        const eqPathway =
          activeProfile?.pathwayId && !incompatible
            ? resolveEquivalencyPathwayId(activeProfile.pathwayId)
            : null
        const spec = eqPathway ? data.pathwayRequirements.pathways[eqPathway] : undefined

        return (
          <>
            <PageHeader
              title="Transfer Requirements Tracker"
              description="Persistent checklist plus structured ONE_OF pathway requirements."
            />
            {audit && activeProfile ? (
              <PathwayMismatchBanner
                compatibility={audit.destinationPathwayCompatibility}
                destination={dest ?? null}
                pathwayDestination={
                  data.institutions.find(
                    (i) => i.id === audit.destinationPathwayCompatibility.pathwayDestinationInstitutionId,
                  ) ?? null
                }
                onSwitchDestinationToPathway={() =>
                  upsertProfile(
                    applySwitchDestinationToPathway(
                      activeProfile,
                      audit.destinationPathwayCompatibility.pathwayDestinationInstitutionId,
                    ),
                  )
                }
                onClearPathway={() => upsertProfile(applyClearIncompatiblePathway(activeProfile))}
              />
            ) : null}
            {!activeProfile ? (
              <p className="text-sm">Load a profile from Getting Started or Dashboard.</p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                <Card title="Destination">
                  <p className="text-sm font-medium">{dest?.name ?? 'Not set'}</p>
                  <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
                    {!activeProfile.pathwayId
                      ? 'Cannot evaluate — no pathway selected.'
                      : audit?.equivalencySuppressed
                        ? 'Unavailable — institutional review required.'
                        : `Verified-direct rows completed: ${transferReady.length}`}
                  </p>
                </Card>
                <Card title="Pathway requirement groups">
                  {!activeProfile.pathwayId ? (
                    <p className="text-sm text-zinc-600 dark:text-zinc-300">Cannot evaluate — no pathway selected.</p>
                  ) : audit?.mandatoryGroupProgress.status === 'unavailable' ? (
                    <p className="text-sm text-amber-800 dark:text-amber-200">Unavailable</p>
                  ) : (
                    <>
                      <p className="text-2xl font-semibold tabular-nums">{audit!.mandatoryGroupProgress.fractionLabel}</p>
                      <p className="text-sm text-zinc-600 dark:text-zinc-300">
                        {audit!.mandatoryGroupProgress.percentLabel} mandatory groups satisfied · {audit!.remainingCourseIds.length}{' '}
                        courses still active on map
                      </p>
                    </>
                  )}
                </Card>
              </div>
            )}
            {activeProfile ? (
              <Card title="Transfer checklist (saved in this browser)" className="mt-4">
                <ul className="space-y-2 text-sm">
                  {checklistItems.map((item) => (
                    <li key={item}>
                      <label className="flex items-start gap-2">
                        <input
                          type="checkbox"
                          checked={Boolean(checklist[item])}
                          onChange={(e) =>
                            persistChecklist({ ...checklist, [item]: e.target.checked })
                          }
                        />
                        <span>{item}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              </Card>
            ) : null}
            {spec ? (
              <div className="mt-4">
                <RequirementGroupsPanel
                  spec={spec}
                  courses={data.courses}
                  completedCourseIds={passingCompleted}
                />
              </div>
            ) : null}
            {dest?.course_equivalency_default_classification ? (
              <Card title="Private / limited public equivalency" className="mt-4">
                <p className="text-sm">
                  Default classification for {dest.name}: {dest.course_equivalency_default_classification}
                </p>
              </Card>
            ) : null}
            {pendingReview.length > 0 && destId !== 'bhcc' ? (
              <p className="mt-4 text-xs text-zinc-500">
                {pendingReview.length} rows tagged to destination id in dataset (many maps use &quot;unknown&quot;
                institution id).
              </p>
            ) : null}
          </>
        )
      }}
    </DataGate>
  )
}