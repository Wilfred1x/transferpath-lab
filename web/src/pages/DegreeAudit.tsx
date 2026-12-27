import { DataGate } from '../components/DataGate'
import { DisclaimerBanner } from '../components/DisclaimerBanner'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { CourseLabel } from '../components/CourseLabel'
import { RequirementGroupsPanel } from '../components/RequirementGroupsPanel'
import { useProfile } from '../context/ProfileContext'
import { runDegreeAudit, resolveEquivalencyPathwayId } from '../engine/degreeAudit'
import { scheduleCourses } from '../engine/scheduler'
import {
  formatAuditScope,
  formatClassification,
  formatPathwayHeadline,
  formatScheduleTerms,
} from '../lib/formatLabels'
import { prerequisiteStatusLabel } from '../lib/prerequisiteStatus'
import { ScheduleFeasibilityBadge, conditionalFeasibilityNote } from '../components/ScheduleFeasibilityBadge'

export function DegreeAuditPage() {
  const { activeProfile } = useProfile()

  return (
    <>
      <DisclaimerBanner variant="audit" />
      <DataGate>
        {(data) => {
          if (!activeProfile) {
            return <PageHeader title="Degree Audit" description="Select or create a profile to run an audit." />
          }
          const audit = runDegreeAudit({
            completedCourseIds: new Set(activeProfile.completedCourseIds),
            grades: activeProfile.grades,
            pathwayDocumentId: activeProfile.pathwayId,
            equivalencies: data.equivalencies,
            courses: data.courses,
            pathwayRequirements: data.pathwayRequirements,
          })
          const schedule = scheduleCourses(data.courses, audit.remainingCourseIds)
          const unverifiedRemaining = audit.remainingCourseIds.filter((id) => {
            const c = data.courses.find((course) => course.id === id)
            return (c?.prerequisite_status ?? 'unverified_missing') === 'unverified_missing'
          })
          const pathway = data.pathways.find((p) => p.id === activeProfile.pathwayId)
          const eqPathway = resolveEquivalencyPathwayId(activeProfile.pathwayId)
          const spec = eqPathway ? data.pathwayRequirements.pathways[eqPathway] : undefined

          return (
            <>
              <PageHeader title="Degree Audit" description={audit.unofficialNotice} />
              <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
                {audit.auditScopeNotice}
              </p>
              {unverifiedRemaining.length > 0 ? (
                <p className="mb-4 rounded-lg border border-amber-300 bg-amber-50/80 px-3 py-2 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/20 dark:text-amber-100">
                  {unverifiedRemaining.length} remaining pathway course(s) have{' '}
                  {prerequisiteStatusLabel('unverified_missing').toLowerCase()}. Scheduling and audits still use
                  catalog AST rows where present; confirm prerequisites with BHCC before registering.
                </p>
              ) : null}
              <div className="grid gap-4 md:grid-cols-3">
                <Card title="Summary">
                  <p className="text-2xl font-semibold">{audit.totalCreditsCompleted}</p>
                  <p className="text-sm text-zinc-500">credits completed (catalog rows)</p>
                  <p className="mt-3 text-sm">
                    Scheduled pathway courses still needed: {audit.remainingCourseIds.length} (
                    {audit.pathwayMappedComplete ? 'mapped groups satisfied' : 'in progress'})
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
                  {schedule.feasible ? (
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
                    <p className="text-sm text-amber-700">{schedule.message}</p>
                  )}
                </Card>
              </div>
              {spec ? (
                <Card title="Pathway requirements" className="mt-4">
                  <RequirementGroupsPanel
                    spec={spec}
                    courses={data.courses}
                    completedCourseIds={new Set(activeProfile.completedCourseIds)}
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
                              g.one_of.some((id) => activeProfile.completedCourseIds.includes(id)),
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