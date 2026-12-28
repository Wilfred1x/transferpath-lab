import { useMemo, useState } from 'react'
import { DataGate } from '../components/DataGate'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { filterEquivalencies } from '../engine/equivalencies'
import { CourseLabel } from '../components/CourseLabel'
import type { Course, EquivalencyRecord, Institution, Pathway } from '../types/data'
import { equivalencyPathwayLabel } from '../lib/pathwayLabels'
import { formatClassification } from '../lib/formatLabels'

function EquivalencyTable({
  courses,
  equivalencies,
  pathways,
  institutions,
}: {
  courses: Course[]
  equivalencies: EquivalencyRecord[]
  pathways: Pathway[]
  institutions: Institution[]
}) {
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
              {equivalencyPathwayLabel(id, pathways, institutions)}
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
              {formatClassification(c)}
            </option>
          ))}
        </select>
        <span className="text-sm text-zinc-500">{rows.length} rows</span>
      </div>
      <Card>
        <div className="overflow-x-auto">
          <table className="tpl-table w-full text-left text-sm">
            <thead>
              <tr>
                <th>Source</th>
                <th>Pathway map</th>
                <th>Destination course</th>
                <th>Status</th>
                <th className="tabular-nums">Credits</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>
                    <CourseLabel courses={courses} courseId={r.source_course_id} />
                  </td>
                  <td className="max-w-[14rem] text-xs leading-snug text-zinc-700 dark:text-zinc-200">
                    {equivalencyPathwayLabel(r.pathway_id, pathways, institutions)}
                  </td>
                  <td>
                    {r.destination_course_code} — {r.destination_course_title}
                  </td>
                  <td className="text-xs">{formatClassification(r.classification)}</td>
                  <td className="tabular-nums">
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
          <EquivalencyTable
            courses={data.courses}
            equivalencies={data.equivalencies}
            pathways={data.pathways}
            institutions={data.institutions}
          />
        </>
      )}
    </DataGate>
  )
}