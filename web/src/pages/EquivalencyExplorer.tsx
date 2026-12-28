import { useMemo, useState } from 'react'
import { DataGate } from '../components/DataGate'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { filterEquivalencies } from '../engine/equivalencies'
import { CourseLabel } from '../components/CourseLabel'
import type { Course, EquivalencyRecord } from '../types/data'

function EquivalencyTable({ courses, equivalencies }: { courses: Course[]; equivalencies: EquivalencyRecord[] }) {
  const [pathwayId, setPathwayId] = useState('')
  const [classification, setClassification] = useState('')

  const pathwayIds = useMemo(
    () => [...new Set(equivalencies.map((r) => r.pathway_id))].sort(),
    [equivalencies],
  )
  const classes = useMemo(
    () => [...new Set(equivalencies.map((r) => r.classification))].sort(),
    [equivalencies],
  )
  const rows = filterEquivalencies(equivalencies, {
    pathwayId: pathwayId || undefined,
    classification: classification || undefined,
  })

  return (
    <>
      <div className="mb-4 flex flex-wrap gap-3">
        <select
          className="rounded border border-zinc-300 px-2 py-1 text-sm dark:border-zinc-600 dark:bg-zinc-950"
          value={pathwayId}
          onChange={(e) => setPathwayId(e.target.value)}
        >
          <option value="">All pathway maps</option>
          {pathwayIds.map((id) => (
            <option key={id} value={id}>
              {id}
            </option>
          ))}
        </select>
        <select
          className="rounded border border-zinc-300 px-2 py-1 text-sm dark:border-zinc-600 dark:bg-zinc-950"
          value={classification}
          onChange={(e) => setClassification(e.target.value)}
        >
          <option value="">All classifications</option>
          {classes.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <span className="text-sm text-zinc-500">{rows.length} rows</span>
      </div>
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-700">
                <th className="py-2">Source</th>
                <th>Pathway / Destination</th>
                <th>Destination course</th>
                <th>Class</th>
                <th>Credits</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-zinc-100 dark:border-zinc-800">
                  <td className="py-2">
                    <CourseLabel courses={courses} courseId={r.source_course_id} />
                  </td>
                  <td className="text-xs text-zinc-600 dark:text-zinc-300">{r.pathway_id}</td>
                  <td>
                    {r.destination_course_code} — {r.destination_course_title}
                  </td>
                  <td className="text-xs">{r.classification}</td>
                  <td>
                    {r.source_credits}→{r.destination_credits_awarded}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  )
}

export function EquivalencyExplorer() {
  return (
    <DataGate>
      {(data) => (
        <>
          <PageHeader
            title="Equivalency Explorer"
            description="MassTransfer-derived equivalency rows from mass_transfer.json only."
          />
          <EquivalencyTable courses={data.courses} equivalencies={data.equivalencies} />
        </>
      )}
    </DataGate>
  )
}