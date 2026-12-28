import { DataGate } from '../components/DataGate'
import { DisclaimerBanner } from '../components/DisclaimerBanner'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { CourseLabel } from '../components/CourseLabel'
import { RequirementGroupsPanel } from '../components/RequirementGroupsPanel'
import { useProfile } from '../hooks/useProfile'
import { runDegreeAudit, resolveEquivalencyPathwayId } from '../engine/degreeAudit'
import { degreeAuditInput } from '../engine/auditContext'
import { passingCompletedSet } from '../engine/academicProgress'
import { PathwayMismatchBanner } from '../components/PathwayMismatchBanner'
import { scheduleCourses } from '../engine/scheduler'
import {
  formatAuditScope,
  formatClassification,
  formatPathwayHeadline,
  formatScheduleTerms,
} from '../lib/formatLabels'
import { prerequisiteStatusLabel } from '../lib/prerequisiteStatus'
import { ScheduleFeasibilityBadge } from '../components/ScheduleFeasibilityBadge'
import { conditionalFeasibilityNote } from '../lib/conditionalFeasibilityNote'
import { ProfileOnboardingCTA } from '../components/ProfileOnboardingCTA'
import { applyClearIncompatiblePathway, applySwitchDestinationToPathway } from '../lib/pathwayMismatchActions'

export function DegreeAuditPage() {
  const { activeProfile, upsertProfile } = useProfile()

  return (
    <>
      <DisclaimerBanner variant="audit" />
      <DataGate>
        {(data) => {
          if (!activeProfile) {
            return (
              <>
                <PageHeader title="Degree Audit" description="Review mapped pathway requirements against your completed courses." />
                <ProfileOnboardingCTA />
              </>
            )
          }
          const audit = runDegreeAudit(degreeAuditInput(data, activeProfile))
          const passing = passingCompletedSet(
            new Set(activeProfile.completedCourseIds),
            activeProfile.grades,
            { attemptsByCourse: activeProfile.gradeAttemptsByCourse },
          )
          const hasPathway = Boolean(activeProfile.pathwayId)
          const mismatch = hasPathway && (!audit.destinationPathwayCompatibility.compatible || audit.equivalencySuppressed)
          const schedule = hasPathway && !mismatch ? scheduleCourses(data.courses, audit.remainingCourseIds) : null
          const unverifiedRemaining = audit.remainingCourseIds.filter((id) => {
            const c = data.courses.find((course) => course.id === id)
            return (c?.prerequisite_status ?? 'unverified_missing') === 'unverified_missing'
          })
          const pathway = data.pathways.find((p) => p.id === activeProfile.pathwayId)
          const eqPathway = !mismatch ? resolveEquivalencyPathwayId(activeProfile.pathwayId) : null
          const spec = eqPathway ? data.pathwayRequirements.pathways[eqPathway] : undefined

          return (
            <>
              <PageHeader title="Degree Audit" description={audit.unofficialNotice} />
              <PathwayMismatchBanner
                compatibility={audit.destinationPathwayCompatibility}
                destination={
                  data.institutions.find((i) => i.id === activeProfile.destinationInstitutionId) ?? null
                }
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
              <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
                {audit.auditScopeNotice}
              </p>
              {unverifiedRemaining.length > 0 ? (
                <p className="mb-4 rounded-lg border border-amber-300 bg-amber-50/80 px-3 py-2 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/20 dark:text-amber-100">
                  {unverifiedRemaining.length} remaining pathway course(s) have{' '}
                  {prerequisiteStatusLabel('unverified_missing')}. Confirm official BHCC prerequisites before registering.
                </p>
              ) : null}
              <div className="grid gap-4 md:grid-cols-3">
                <Card title="Summary">
                  {!mismatch && hasPathway && audit.mandatoryGroupProgress.status !== 'unavailable' ? (
                    <p className="mb-2 text-2xl font-semibold tabular-nums" data-testid="mandatory-group-progress">
                      {audit.mandatoryGroupProgress.fractionLabel}{' '}
                      <span className="text-base font-medium text-zinc-600 dark:text-zinc-300">
                        ({audit.mandatoryGroupProgress.percentLabel})
                      </span>
                    </p>
                  ) : null}
                  <p className="text-2xl font-semibold">{audit.totalCreditsCompleted}</p>
                  <p className="text-sm text-zinc-500">degree credits earned (passing attempts)</p>
                  <p className="mt-1 text-xs text-zinc-500">
                    {audit.totalCreditsAttempted} credits attempted; F/W/developmental rows do not earn degree credit.
                  </p>
                  <p className="mt-3 text-sm">
                    {!hasPathway
                      ? 'Cannot evaluate — no pathway selected.'
                      : mismatch
                        ? 'Unavailable — institutional review required (destination/pathway mismatch).'
                        : `Mandatory groups: ${audit.mandatoryGroupProgress.fractionLabel} (${audit.mandatoryGroupProgress.percentLabel}) · ${
                            audit.remainingCourseIds.length
                          } active courses still to schedule`}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">Scope: {formatAuditScope(audit.auditScope)}</p>
                </Card>
                <Card title="Pathway">
                  {pathway ? (
                    <p className="text-sm font-medium leading-snug">
                      {formatPathwayHeadline(pathway, data.institutions)}
                    </p>
                  ) : (
                    <p className="text-sm text-zinc-500">No pathway selected on this profile.</p>
                  )}
                </Card>
                <Card title="Suggested schedule (remaining)">
                  {!hasPathway ? (
                    <p className="text-sm text-zinc-600 dark:text-zinc-300">Cannot evaluate — no pathway selected.</p>
                  ) : mismatch ? (
                    <p className="text-sm text-amber-800 dark:text-amber-200">
                      Unavailable — destination and pathway do not match. Institutional review required.
                    </p>
                  ) : schedule?.feasible ? (
                    <>
                      <p className="text-sm">{formatScheduleTerms(schedule.terms.length)}</p>
                      <p className="mt-2">
                        <ScheduleFeasibilityBadge
                          qualification={schedule.feasibilityQualification}
                          unverifiedCount={schedule.unverifiedPrereqCourseCount}
                        />
                      </p>
                      {schedule.unverifiedPrereqCourseCount > 0 ? (
                        <p className="mt-2 text-xs text-amber-900 dark:text-amber-100">
                          {conditionalFeasibilityNote(schedule.unverifiedPrereqCourseCount)}
                        </p>
                      ) : null}
                    </>
                  ) : (
                    <p className="text-sm text-amber-700">{schedule?.message ?? 'Schedule unavailable.'}</p>
                  )}
                </Card>
              </div>
              {spec ? (
                <Card title="Pathway requirements" className="mt-4">
                  <RequirementGroupsPanel
                    spec={spec}
                    courses={data.courses}
                    completedCourseIds={passing}
                  />
                </Card>
              ) : null}
              <Card title="Equivalency reference (transfer map)" className="mt-4">
                {audit.transferCreditRows.length === 0 ? (
                  <p className="text-sm">No equivalency rows for this pathway selection.</p>
                ) : (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-zinc-200 dark:border-zinc-700">
                        <th className="py-2 text-left">BHCC</th>
                        <th>Map status</th>
                        <th>Destination</th>
                        <th>Classification</th>
                      </tr>
                    </thead>
                    <tbody>
                      {audit.transferCreditRows.map((row) => {
                        const inRemaining = audit.remainingCourseIds.includes(row.sourceCourseId)
                        const orAlt =
                          spec &&
                          !inRemaining &&
                          !row.completed &&
                          spec.requirement_groups.some(
                            (g) =>
                              g.one_of?.includes(row.sourceCourseId) &&
                              g.one_of.some((id) => passing.has(id)),
                          )
                        return (
                          <tr key={row.sourceCourseId} className="border-b border-zinc-100 dark:border-zinc-800">
                            <td className="py-2">
                              <CourseLabel courses={data.courses} courseId={row.sourceCourseId} />
                            </td>
                            <td>
                              {row.completed
                                ? 'Completed'
                                : orAlt
                                  ? 'OR alternative (not needed)'
                                  : inRemaining
                                    ? 'Still needed'
                                    : 'On map'}
                            </td>
                            <td>
                              {row.destinationCourseCode} ({row.destinationCreditsAwarded} cr)
                            </td>
                            <td className="text-xs">{formatClassification(row.classification)}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                )}
              </Card>
            </>
          )
        }}
      </DataGate>
    </>
  )
}