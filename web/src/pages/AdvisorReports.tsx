import { DataGate } from '../components/DataGate'
import { DisclaimerBanner } from '../components/DisclaimerBanner'
import { PageHeader } from '../components/PageHeader'
import { CourseLabel } from '../components/CourseLabel'
import { useProfile } from '../context/ProfileContext'
import { runDegreeAudit } from '../engine/degreeAudit'
import { scheduleCourses } from '../engine/scheduler'

export function AdvisorReports() {
  const { activeProfile } = useProfile()

  const printReport = () => window.print()

  return (
    <>
      <DisclaimerBanner variant="audit" />
      <DataGate>
        {(data) => {
          if (!activeProfile) {
            return <PageHeader title="Advisor Reports" description="Select a profile to generate a printable summary." />
          }
          const audit = runDegreeAudit({
            completedCourseIds: new Set(activeProfile.completedCourseIds),
            grades: activeProfile.grades,
            pathwayDocumentId: activeProfile.pathwayId,
            equivalencies: data.equivalencies,
            courses: data.courses,
          })
          const schedule = scheduleCourses(data.courses, audit.remainingCourseIds)
          const pathway = data.pathways.find((p) => p.id === activeProfile.pathwayId)

          return (
            <div className="print-report">
              <PageHeader
                title="Advisor Reports"
                description="Print-friendly unofficial summary for advising conversations. Not an official transcript or degree audit."
              />
              <button
                type="button"
                onClick={printReport}
                className="mb-4 rounded-lg bg-teal-700 px-4 py-2 text-sm text-white print:hidden"
              >
                Print / export PDF
              </button>
              <article className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
                <h3 className="text-lg font-semibold">TransferPath Lab — Advising Summary</h3>
                <p className="text-sm text-zinc-600">Generated in browser; unofficial only.</p>
                <section className="mt-4 text-sm">
                  <p>
                    <strong>Student label:</strong> {activeProfile.name || activeProfile.label}
                  </p>
                  <p>
                    <strong>Pathway:</strong> {pathway?.name ?? 'Not selected'}
                  </p>
                  <p>
                    <strong>Credits completed (catalog sum):</strong> {audit.totalCreditsCompleted}
                  </p>
                </section>
                <section className="mt-4">
                  <h4 className="font-medium">Completed courses</h4>
                  <ul className="mt-2 list-disc pl-5 text-sm">
                    {activeProfile.completedCourseIds.map((id) => (
                      <li key={id}>
                        <CourseLabel courses={data.courses} courseId={id} />
                        {activeProfile.grades[id] ? ` — ${activeProfile.grades[id]}` : ''}
                      </li>
                    ))}
                  </ul>
                </section>
                <section className="mt-4">
                  <h4 className="font-medium">Remaining map courses</h4>
                  <ul className="mt-2 list-disc pl-5 text-sm">
                    {audit.remainingCourseIds.map((id) => (
                      <li key={id}>
                        <CourseLabel courses={data.courses} courseId={id} />
                      </li>
                    ))}
                  </ul>
                </section>
                {schedule.feasible ? (
                  <section className="mt-4">
                    <h4 className="font-medium">Suggested term plan (remaining)</h4>
                    <ol className="mt-2 list-decimal pl-5 text-sm">
                      {schedule.terms.map((t) => (
                        <li key={t.termIndex}>
                          Term {t.termIndex + 1}: {t.courseIds.join(', ')} ({t.credits} cr)
                        </li>
                      ))}
                    </ol>
                  </section>
                ) : null}
                <p className="mt-6 text-xs text-zinc-500">
                  Contact: wilfred.assolloh@bhcc.edu · Confirm all decisions with official institutional advisors.
                </p>
              </article>
            </div>
          )
        }}
      </DataGate>
    </>
  )
}