import { DataGate } from '../components/DataGate'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { CourseLabel } from '../components/CourseLabel'
import { useProfile } from '../hooks/useProfile'
import { filterEquivalencies } from '../engine/equivalencies'
import { PATHWAY_EQ_ALIAS } from '../engine/degreeAudit'
import { passingCompletedSet } from '../engine/academicProgress'
import { RequirementGroupsPanel } from '../components/RequirementGroupsPanel'
import { formatPathwayHeadline } from '../lib/formatLabels'

export function PathwayBuilder() {
  const { activeProfile, upsertProfile } = useProfile()

  return (
    <DataGate>
      {(data) => (
        <>
          <PageHeader
            title="Pathway Builder"
            description="Compare documented A2B and campus-map pathways. Selecting a pathway updates your active profile when saved."
          />
          <p className="mb-4 text-sm">
            After choosing a pathway, open{' '}
            <a className="text-teal-700 underline dark:text-teal-400" href="#/semester-planner">
              Interactive Semester Planner
            </a>{' '}
            to arrange remaining courses by term with live validation.
          </p>
          <div className="grid gap-4">
            {data.pathways.map((pw) => {
              const eqId = PATHWAY_EQ_ALIAS[pw.id]
              const eqCount = eqId
                ? filterEquivalencies(data.equivalencies, { pathwayId: eqId }).length
                : 0
              const dest = data.institutions.find((i) => i.id === pw.destination_institution_id)
              return (
                <Card key={pw.id}>
                  <h3 className="text-base font-semibold">{formatPathwayHeadline(pw, data.institutions)}</h3>
                  <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                    {pw.origin_program} · {pw.type.replace(/_/g, ' ')}
                  </p>
                  <p className="mt-2 text-xs text-zinc-500">
                    Type: {pw.type}
                    {eqCount ? ` · ${eqCount} equivalency rows in dataset` : ' · No course-map rows in equivalency file'}
                  </p>
                  {pw.advisor_notes?.length ? (
                    <ul className="mt-2 list-disc pl-5 text-sm text-zinc-700 dark:text-zinc-300">
                      {pw.advisor_notes.map((n) => (
                        <li key={n}>{n}</li>
                      ))}
                    </ul>
                  ) : null}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <a
                      className="text-sm text-teal-700 underline dark:text-teal-400"
                      href={pw.pathway_url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Official MassTransfer page
                    </a>
                    {activeProfile ? (
                      <button
                        type="button"
                        className="rounded-lg bg-teal-700 px-3 py-1.5 text-sm text-white"
                        onClick={() =>
                          upsertProfile({
                            ...activeProfile,
                            pathwayId: pw.id,
                            destinationInstitutionId: pw.destination_institution_id,
                          })
                        }
                      >
                        Set as active pathway
                      </button>
                    ) : null}
                  </div>
                  {eqId && data.pathwayRequirements.pathways[eqId] ? (
                    <div className="mt-3 border-t border-zinc-100 pt-3 dark:border-zinc-800">
                      <p className="mb-2 text-xs font-medium uppercase text-zinc-500">Requirement groups (OR groups shown once)</p>
                      <RequirementGroupsPanel
                        spec={data.pathwayRequirements.pathways[eqId]}
                        courses={data.courses}
                        completedCourseIds={
                          activeProfile
                            ? passingCompletedSet(
                                new Set(activeProfile.completedCourseIds),
                                activeProfile.grades,
                                { attemptsByCourse: activeProfile.gradeAttemptsByCourse },
                              )
                            : new Set()
                        }
                      />
                      {data.pathwayRequirements.pathways[eqId].catalog_candidate_course_ids?.length ? (
                        <div className="mt-3">
                          <h3 className="text-sm font-semibold">Catalog course candidates — institutional review required</h3>
                          <p className="text-xs text-zinc-500">{data.pathwayRequirements.pathways[eqId].catalog_candidate_note}</p>
                          <ul className="list-disc pl-5 text-sm">
                            {data.pathwayRequirements.pathways[eqId].catalog_candidate_course_ids?.map((cid) => (
                              <li key={cid}><CourseLabel courseId={cid} courses={data.courses} /></li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                  {dest ? (
                    <p className="mt-2 text-xs text-zinc-500">Destination: {dest.name}</p>
                  ) : null}
                </Card>
              )
            })}
          </div>
        </>
      )}
    </DataGate>
  )
}