import { useRef, useState } from 'react'
import { DataGate } from '../components/DataGate'
import { DisclaimerBanner } from '../components/DisclaimerBanner'
import { PageHeader } from '../components/PageHeader'
import { CourseLabel } from '../components/CourseLabel'
import { ErrorAlert } from '../components/ErrorAlert'
import { useProfile } from '../context/ProfileContext'
import { runDegreeAudit } from '../engine/degreeAudit'
import { scheduleCourses } from '../engine/scheduler'
import { ScheduleFeasibilityBadge, conditionalFeasibilityNote } from '../components/ScheduleFeasibilityBadge'
import { downloadBlob, downloadText } from '../lib/download'
import {
  ADVISOR_CONFIRMATION_QUESTIONS,
  buildAdvisorReportCsv,
  buildAdvisorReportJson,
  citationFooter,
} from '../lib/advisorReport'

export function AdvisorReports() {
  const { activeProfile, importJson } = useProfile()
  const fileRef = useRef<HTMLInputElement>(null)
  const [importError, setImportError] = useState<string | null>(null)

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
            pathwayRequirements: data.pathwayRequirements,
          })
          const schedule = scheduleCourses(data.courses, audit.remainingCourseIds)
          const pathway = data.pathways.find((p) => p.id === activeProfile.pathwayId)
          const reportJson = buildAdvisorReportJson({
            generatedAt: new Date().toISOString(),
            profileLabel: activeProfile.name || activeProfile.label,
            pathwayName: pathway?.name ?? null,
            unofficialNotice: audit.unofficialNotice,
            completedCourseIds: activeProfile.completedCourseIds,
            remainingCourseIds: audit.remainingCourseIds,
            schedule: schedule.feasible ? schedule : null,
            contactEmail: 'wilfred.assolloh@bhcc.edu',
            retrievalDateNote: citationFooter(data.institutions, data.pathways, data.equivalencies),
          })
          const csv = buildAdvisorReportCsv(data.courses, activeProfile.completedCourseIds, audit.remainingCourseIds)

          return (
            <div className="print-report">
              <PageHeader
                title="Advisor Reports"
                description="Print-friendly unofficial summary for advising conversations. Not an official transcript or degree audit."
              />
              <div className="mb-4 flex flex-wrap gap-2 print:hidden">
                <button
                  type="button"
                  onClick={printReport}
                  className="rounded-lg bg-teal-700 px-4 py-2 text-sm text-white"
                >
                  Print / Save as PDF
                </button>
                <button
                  type="button"
                  className="rounded-lg border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-600"
                  onClick={() => downloadBlob('advisor-summary.json', reportJson)}
                >
                  Download JSON
                </button>
                <button
                  type="button"
                  className="rounded-lg border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-600"
                  onClick={() => downloadText('advisor-courses.csv', csv)}
                >
                  Download CSV
                </button>
                <button
                  type="button"
                  className="rounded-lg border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-600"
                  onClick={() => fileRef.current?.click()}
                >
                  Import dashboard JSON
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="application/json"
                  className="sr-only"
                  onChange={async (e) => {
                    const file = e.target.files?.[0]
                    if (!file) return
                    try {
                      const text = await file.text()
                      importJson(text)
                      setImportError(null)
                    } catch {
                      setImportError('Could not parse dashboard JSON. Check export format from Dashboard.')
                    }
                    e.target.value = ''
                  }}
                />
              </div>
              {importError ? <ErrorAlert title="Import failed" message={importError} /> : null}
              <article className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
                <h3 className="text-lg font-semibold">TransferPath Lab — Advising Summary</h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Generated in browser; unofficial only.</p>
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
                  <h4 className="font-medium">Questions to confirm with your academic advisor</h4>
                  <ol className="mt-2 list-decimal pl-5 text-sm">
                    {ADVISOR_CONFIRMATION_QUESTIONS.map((q) => (
                      <li key={q}>{q}</li>
                    ))}
                  </ol>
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
                    <p className="mt-1">
                      <ScheduleFeasibilityBadge
                        qualification={schedule.feasibilityQualification}
                        unverifiedCount={schedule.unverifiedPrereqCourseCount}
                      />
                    </p>
                    {schedule.unverifiedPrereqCourseCount > 0 ? (
                      <p className="mt-1 text-xs text-amber-900 dark:text-amber-100">
                        {conditionalFeasibilityNote(schedule.unverifiedPrereqCourseCount)}
                      </p>
                    ) : null}
                    <ol className="mt-2 list-decimal pl-5 text-sm">
                      {schedule.terms.map((t) => (
                        <li key={t.termIndex}>
                          Term {t.termIndex + 1}: {t.courseIds.join(', ')} ({t.credits} cr)
                        </li>
                      ))}
                    </ol>
                  </section>
                ) : (
                  <p className="mt-4 text-sm text-amber-800 dark:text-amber-300">{schedule.message}</p>
                )}
                <section className="mt-4">
                  <h4 className="font-medium">Sources & verification</h4>
                  <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                    {citationFooter(data.institutions, data.pathways, data.equivalencies)}
                  </p>
                  {pathway?.provenance ? (
                    <p className="mt-1 text-xs">
                      Pathway source:{' '}
                      <a className="text-teal-700 underline" href={pathway.provenance.source_url}>
                        {pathway.provenance.source_url}
                      </a>{' '}
                      (retrieved {pathway.provenance.retrieval_date})
                    </p>
                  ) : null}
                </section>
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