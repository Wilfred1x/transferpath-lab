import { useEffect, useMemo, useRef, useState, type MutableRefObject, type RefObject } from 'react'
import cytoscape, { type Core } from 'cytoscape'
import { DataGate } from '../components/DataGate'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { CourseLabel } from '../components/CourseLabel'
import { useProfile } from '../context/ProfileContext'
import { resolveEquivalencyPathwayId } from '../engine/degreeAudit'
import { activeCoursesForPathway } from '../engine/requirementGroups'
import {
  bottleneckCourseIds,
  detectPrerequisiteCycles,
  subgraphWithPrerequisites,
  subjectPrefix,
  toCytoscapeElements,
  topologicalOrder,
  type NodeStatusClass,
} from '../engine/prerequisiteGraph'
import { pathwaySeedCourseIds } from '../lib/pathwayCourses'

type ViewMode = 'pathway' | 'department' | 'focus'

const DEPT_OPTIONS = ['MAT', 'ECO', 'ENG', 'BIO', 'CHM', 'ACC', 'COM', 'CIS', 'PSY'] as const

export function PrerequisiteExplorer() {
  const containerRef = useRef<HTMLDivElement>(null)
  const cyRef = useRef<Core | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<ViewMode>('pathway')
  const [department, setDepartment] = useState<string>('MAT')
  const [searchId, setSearchId] = useState('')
  const { activeProfile } = useProfile()

  return (
    <DataGate>
      {(data) => {
        const eqPathway = resolveEquivalencyPathwayId(activeProfile?.pathwayId ?? null)
        const spec = eqPathway ? data.pathwayRequirements.pathways[eqPathway] : undefined
        const pathwaySeeds = pathwaySeedCourseIds(
          activeProfile?.pathwayId ?? null,
          data.pathwayRequirements,
          data.equivalencies,
        )
        const remaining = spec
          ? activeCoursesForPathway(
              spec,
              new Set(activeProfile?.completedCourseIds ?? []),
              Object.fromEntries(data.courses.map((c) => [c.id, c])),
            )
          : []

        const seeds = new Set(pathwaySeeds)
        for (const id of remaining) seeds.add(id)
        for (const id of activeProfile?.completedCourseIds ?? []) {
          if (pathwaySeeds.includes(id)) seeds.add(id)
        }

        let filtered = data.courses
        if (viewMode === 'pathway') {
          filtered = seeds.size > 0 ? subgraphWithPrerequisites(data.courses, seeds) : []
        } else if (viewMode === 'department') {
          const deptCourses = data.courses.filter((c) => subjectPrefix(c.code) === department)
          filtered = subgraphWithPrerequisites(data.courses, deptCourses.map((c) => c.id))
        } else if (viewMode === 'focus' && searchId) {
          filtered = subgraphWithPrerequisites(data.courses, [searchId])
        } else if (viewMode === 'focus') {
          filtered = selected ? subgraphWithPrerequisites(data.courses, [selected]) : []
        }

        const cycles = detectPrerequisiteCycles(filtered)
        const order = topologicalOrder(filtered)
        const bottlenecks = bottleneckCourseIds(filtered)
        const completed = new Set(activeProfile?.completedCourseIds ?? [])
        const remainingSet = new Set(remaining)

        const statusById = new Map<string, NodeStatusClass>()
        for (const c of filtered) {
          if (bottlenecks.has(c.id)) statusById.set(c.id, 'status-bottleneck')
          else if (completed.has(c.id)) statusById.set(c.id, 'status-completed')
          else if (remainingSet.has(c.id)) statusById.set(c.id, 'status-remaining')
          else if (pathwaySeeds.includes(c.id)) statusById.set(c.id, 'status-inprogress')
        }

        return (
          <PrereqGraphView
            allCourses={data.courses}
            courses={filtered}
            cycles={cycles}
            order={order}
            containerRef={containerRef}
            cyRef={cyRef}
            selected={selected}
            setSelected={setSelected}
            statusById={statusById}
            viewMode={viewMode}
            setViewMode={setViewMode}
            department={department}
            setDepartment={setDepartment}
            searchId={searchId}
            setSearchId={setSearchId}
            pathwayActive={Boolean(activeProfile?.pathwayId && seeds.size > 0)}
          />
        )
      }}
    </DataGate>
  )
}

function PrereqGraphView({
  allCourses,
  courses,
  cycles,
  order,
  containerRef,
  cyRef,
  selected,
  setSelected,
  statusById,
  viewMode,
  setViewMode,
  department,
  setDepartment,
  searchId,
  setSearchId,
  pathwayActive,
}: {
  allCourses: import('../types/data').Course[]
  courses: import('../types/data').Course[]
  cycles: string[]
  order: string[] | null
  containerRef: RefObject<HTMLDivElement | null>
  cyRef: MutableRefObject<Core | null>
  selected: string | null
  setSelected: (id: string | null) => void
  statusById: Map<string, NodeStatusClass>
  viewMode: ViewMode
  setViewMode: (m: ViewMode) => void
  department: string
  setDepartment: (d: string) => void
  searchId: string
  setSearchId: (s: string) => void
  pathwayActive: boolean
}) {
  const highlight = useMemo(() => (selected ? new Set([selected]) : undefined), [selected])

  useEffect(() => {
    if (!containerRef.current) return
    if (courses.length === 0) {
      if (cyRef.current) {
        cyRef.current.destroy()
        cyRef.current = null
      }
      return
    }
    const elements = toCytoscapeElements(courses, {
      highlightIds: highlight,
      statusById,
      focusId: selected,
    })
    if (cyRef.current) cyRef.current.destroy()
    const cy = cytoscape({
      container: containerRef.current,
      elements,
      minZoom: 0.2,
      maxZoom: 3,
      style: [
        {
          selector: 'node',
          style: {
            label: 'data(label)',
            'text-valign': 'center',
            'text-halign': 'center',
            'font-size': '11px',
            'text-wrap': 'wrap',
            'text-max-width': '100px',
            width: '72px',
            height: '72px',
            'background-color': '#64748b',
            color: '#fff',
            'text-outline-width': '1px',
            'text-outline-color': '#334155',
          },
        },
        { selector: 'node.status-completed', style: { 'background-color': '#0f766e' } },
        { selector: 'node.status-remaining', style: { 'background-color': '#d97706' } },
        { selector: 'node.status-inprogress', style: { 'background-color': '#6366f1' } },
        {
          selector: 'node.status-bottleneck',
          style: { 'background-color': '#dc2626', width: '80px', height: '80px' },
        },
        {
          selector: 'node.highlight',
          style: { 'border-width': '3px', 'border-color': '#fbbf24' },
        },
        {
          selector: 'edge',
          style: {
            width: '2px',
            'line-color': '#94a3b8',
            'target-arrow-color': '#94a3b8',
            'target-arrow-shape': 'triangle',
            'curve-style': 'bezier',
            'arrow-scale': 1.2,
          },
        },
      ],
      layout: {
        name: 'breadthfirst',
        directed: true,
        padding: 40,
        spacingFactor: 1.35,
        avoidOverlap: true,
      },
    })
    cy.on('tap', 'node', (evt) => setSelected(evt.target.id()))
    cy.ready(() => cy.fit(undefined, 40))
    cyRef.current = cy
    return () => {
      cy.destroy()
      cyRef.current = null
    }
  }, [courses, highlight, statusById, selected, containerRef, cyRef, setSelected])

  const zoom = (factor: number) => cyRef.current?.zoom(cyRef.current.zoom() * factor)
  const fit = () => cyRef.current?.fit(undefined, 40)

  return (
    <>
      <PageHeader
        title="Prerequisite Explorer"
        description="Explore prerequisite chains for your active pathway, a department, or a single course. The full 330-course catalog is not drawn at once."
      />
      <Card title="View & filters" className="mb-4">
        <div className="flex flex-wrap gap-4 text-sm">
          <fieldset>
            <legend className="text-xs font-medium uppercase text-zinc-500">Scope</legend>
            <div className="mt-1 flex flex-wrap gap-2">
              {(
                [
                  ['pathway', 'Active pathway + prereqs'],
                  ['department', 'Department'],
                  ['focus', 'Course focus'],
                ] as const
              ).map(([id, label]) => (
                <label key={id} className="flex items-center gap-1">
                  <input
                    type="radio"
                    name="prereq-view"
                    checked={viewMode === id}
                    onChange={() => setViewMode(id)}
                  />
                  {label}
                </label>
              ))}
            </div>
            {viewMode === 'pathway' && !pathwayActive ? (
              <p className="mt-2 text-xs text-amber-800 dark:text-amber-200">
                No pathway on your profile — pick a department or course focus, or set a pathway on Pathway Builder.
              </p>
            ) : null}
          </fieldset>
          {viewMode === 'department' ? (
            <label className="block">
              <span className="text-xs font-medium uppercase text-zinc-500">Subject</span>
              <select
                className="mt-1 block rounded border border-zinc-300 px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
              >
                {DEPT_OPTIONS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {viewMode === 'focus' ? (
            <label className="block min-w-[12rem] flex-1">
              <span className="text-xs font-medium uppercase text-zinc-500">Course</span>
              <select
                className="mt-1 w-full rounded border border-zinc-300 px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950"
                value={searchId}
                onChange={(e) => {
                  setSearchId(e.target.value)
                  setSelected(e.target.value || null)
                }}
              >
                <option value="">Select a course…</option>
                {allCourses
                  .slice()
                  .sort((a, b) => a.code.localeCompare(b.code))
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.title}
                    </option>
                  ))}
              </select>
            </label>
          ) : null}
        </div>
        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          <span className="inline-flex items-center gap-1">
            <span className="h-3 w-3 rounded-full bg-teal-700" /> Completed
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-3 w-3 rounded-full bg-amber-600" /> Remaining (pathway)
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-3 w-3 rounded-full bg-indigo-500" /> On pathway / prereq
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-3 w-3 rounded-full bg-red-600" /> Bottleneck (≥2 dependents)
          </span>
        </div>
        <p className="mt-2 text-xs text-zinc-500">
          Showing {courses.length} course{courses.length === 1 ? '' : 's'} in this subgraph.
        </p>
      </Card>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Graph" className="lg:col-span-2">
          <div className="mb-2 flex flex-wrap gap-2">
            <button type="button" className="rounded border px-2 py-1 text-xs" onClick={() => zoom(1.2)}>
              Zoom in
            </button>
            <button type="button" className="rounded border px-2 py-1 text-xs" onClick={() => zoom(0.85)}>
              Zoom out
            </button>
            <button type="button" className="rounded border px-2 py-1 text-xs" onClick={fit}>
              Fit to screen
            </button>
            {selected ? (
              <button type="button" className="rounded border px-2 py-1 text-xs" onClick={() => setSelected(null)}>
                Clear selection
              </button>
            ) : null}
          </div>
          {courses.length === 0 ? (
            <p className="text-sm text-zinc-500">Choose a scope and course to render the graph.</p>
          ) : (
            <div
              ref={containerRef}
              className="h-[520px] w-full rounded-lg border border-zinc-200 bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950"
            />
          )}
          {selected ? (
            <p className="mt-2 text-sm">
              Selected: <CourseLabel courses={allCourses} courseId={selected} />
            </p>
          ) : null}
        </Card>
        <div className="space-y-4">
          <Card title="Validation">
            {cycles.length ? (
              <ul className="text-sm text-red-700 dark:text-red-400">
                {cycles.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-teal-700 dark:text-teal-400">No cycles in this subgraph</p>
            )}
          </Card>
          <Card title="Topological order (subgraph)">
            {order ? (
              <ol className="max-h-64 list-decimal pl-5 text-xs">
                {order.map((id) => {
                  const c = allCourses.find((x) => x.id === id)
                  return <li key={id}>{c ? c.code : id}</li>
                })}
              </ol>
            ) : (
              <p className="text-sm">Unavailable (cycle).</p>
            )}
          </Card>
        </div>
      </div>
    </>
  )
}