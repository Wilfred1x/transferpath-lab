import { DataGate } from '../components/DataGate'
import { DisclaimerBanner } from '../components/DisclaimerBanner'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { CourseLabel } from '../components/CourseLabel'
import { useProfile } from '../context/ProfileContext'
import { runDegreeAudit } from '../engine/degreeAudit'
import { scheduleCourses } from '../engine/scheduler'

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
          })
          const schedule = scheduleCourses(data.courses, audit.remainingCourseIds)

          return (
            <>
              <PageHeader
                title="Degree Audit"
                description={audit.unofficialNotice}
              />
              <div className="grid gap-4 md:grid-cols-3">
                <Card title="Summary">
                  <p className="text-2xl font-semibold">{audit.totalCreditsCompleted}</p>
                  <p className="text-sm text-zinc-500">credits completed (catalog rows)</p>
                  <p className="mt-3 text-sm">
                    Pathway map coverage: {audit.completedInPathway.length}/{audit.requiredCourseIds.length || '—'}
                  </p>
                </Card>
                <Card title="Equivalency map">
                  <p className="text-sm font-mono">{audit.equivalencyPathwayId ?? 'No course map linked to this pathway id'}</p>
                </Card>
                <Card title="Suggested schedule (remaining)">
                  {schedule.feasible ? (
                    <p className="text-sm">{schedule.terms.length} terms @ max 15 credits</p>
                  ) : (
                    <p className="text-sm text-amber-700">{schedule.message}</p>
                  )}
                </Card>
              </div>
              <Card title="Transfer credit rows" className="mt-4">
                {audit.transferCreditRows.length === 0 ? (
                  <p className="text-sm">No equivalency rows for this pathway selection.</p>
                ) : (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-zinc-200 dark:border-zinc-700">
                        <th className="py-2 text-left">BHCC</th>
                        <th>Status</th>
                        <th>Destination</th>
                        <th>Classification</th>
                      </tr>
                    </thead>
                    <tbody>
                      {audit.transferCreditRows.map((row) => (
                        <tr key={row.sourceCourseId} className="border-b border-zinc-100 dark:border-zinc-800">
                          <td className="py-2">
                            <CourseLabel courses={data.courses} courseId={row.sourceCourseId} />
                          </td>
                          <td>{row.completed ? 'Completed' : 'Remaining'}</td>
                          <td>
                            {row.destinationCourseCode} ({row.destinationCreditsAwarded} cr)
                          </td>
                          <td className="text-xs">{row.classification}</td>
                        </tr>
                      ))}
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