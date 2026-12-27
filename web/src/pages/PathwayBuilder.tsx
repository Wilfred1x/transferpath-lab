import { DataGate } from '../components/DataGate'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { useProfile } from '../context/ProfileContext'
import { filterEquivalencies } from '../engine/equivalencies'
import { PATHWAY_EQ_ALIAS } from '../engine/degreeAudit'
import { CourseLabel } from '../components/CourseLabel'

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
                  <h3 className="text-base font-semibold">{pw.name}</h3>
                  <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                    {pw.origin_program} → {pw.destination_program}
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
                  {eqId ? (
                    <div className="mt-3 border-t border-zinc-100 pt-3 dark:border-zinc-800">
                      <p className="text-xs font-medium uppercase text-zinc-500">Mapped BHCC courses</p>
                      <ul className="mt-1 text-sm">
                        {filterEquivalencies(data.equivalencies, { pathwayId: eqId })
                          .map((r) => r.source_course_id)
                          .filter((id, i, arr) => arr.indexOf(id) === i)
                          .map((id) => (
                            <li key={id}>
                              <CourseLabel courses={data.courses} courseId={id} />
                            </li>
                          ))}
                      </ul>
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