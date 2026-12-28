import { passingCompletedSet } from '../engine/academicProgress'
import { useEffect, useMemo, useRef, useState, type MutableRefObject, type RefObject } from 'react'
import cytoscape, { type Core } from 'cytoscape'
import { DataGate } from '../components/DataGate'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { CourseLabel } from '../components/CourseLabel'
import { useProfile } from '../hooks/useProfile'
import { resolveEquivalencyPathwayId } from '../engine/degreeAudit'
import { activeCoursesForPathway } from '../engine/requirementGroups'
import {
  bottleneckCourseIds,
  detectPrerequisiteCycles,
  criticalPathToTarget,
  downstreamCourseIds,
  subgraphAroundSeeds,
  subgraphWithPrerequisites,
  subjectPrefix,
  toCytoscapeElements,
  topologicalOrder,
  unconnectedCourses,
  type NodeStatusClass,
} from '../engine/prerequisiteGraph'
import { pathwaySeedCourseIds } from '../lib/pathwayCourses'
import {
  coursesByPrerequisiteStatus,
  prerequisiteStatusCounts,
  prerequisiteStatusLabel,
} from '../lib/prerequisiteStatus'
import { useTheme } from '../hooks/useTheme'

type ViewMode = 'pathway' | 'department' | 'focus'
type ContentTab = 'graph' | 'verified_none' | 'unverified' | 'list'

const DEPT_OPTIONS = ['MAT', 'ECO', 'ENG', 'BIO', 'CHM', 'ACC', 'COM', 'CIS', 'PSY'] as const

export function PrerequisiteExplorer() {
  const containerRef = useRef<HTMLDivElement>(null)
  const cyRef = useRef<Core | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<ViewMode>('pathway')
  const [department, setDepartment] = useState<string>('MAT')
  const [searchId, setSearchId] = useState('')
  const [contentTab, setContentTab] = useState<ContentTab>('graph')
  const [topoFilter, setTopoFilter] = useState('')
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
          filtered = subgraphAroundSeeds(data.courses, [searchId], {
            includeUpstream: true,
            includeDownstream: true,
          })
        } else if (viewMode === 'focus') {
          filtered = selected
            ? subgraphAroundSeeds(data.courses, [selected], {
                includeUpstream: true,
                includeDownstream: true,
              })
            : []
        }

        const statusCounts = prerequisiteStatusCounts(data.courses)
        const verifiedNoneList = coursesByPrerequisiteStatus(data.courses, 'verified_none')
        const unverifiedList = coursesByPrerequisiteStatus(data.courses, 'unverified_missing')
        const disconnected = unconnectedCourses(
          data.courses.filter((c) => c.prerequisite_status === 'verified_none'),
        )

        const cycles = detectPrerequisiteCycles(filtered)
        const order = topologicalOrder(filtered)
        const bottlenecks = bottleneckCourseIds(filtered)
        const focusId = searchId || selected
        const criticalIds = focusId
          ? new Set(criticalPathToTarget(filtered, focusId))
          : undefined
        const completed = passingCompletedSet(
          new Set(activeProfile?.completedCourseIds ?? []),
          activeProfile?.grades ?? {},
          { attemptsByCourse: activeProfile?.gradeAttemptsByCourse },
        )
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
            contentTab={contentTab}
            setContentTab={setContentTab}
            topoFilter={topoFilter}
            setTopoFilter={setTopoFilter}
            disconnected={disconnected}
            verifiedNoneList={verifiedNoneList}
            unverifiedList={unverifiedList}
            statusCounts={statusCounts}
            criticalIds={criticalIds}
            focusId={focusId}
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
  contentTab,
  setContentTab,
  topoFilter,
  setTopoFilter,
  disconnected,
  verifiedNoneList,
  unverifiedList,
  statusCounts,
  criticalIds,
  focusId,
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
  contentTab: ContentTab
  setContentTab: (t: ContentTab) => void
  topoFilter: string
  setTopoFilter: (s: string) => void
  disconnected: import('../types/data').Course[]
  verifiedNoneList: import('../types/data').Course[]
  unverifiedList: import('../types/data').Course[]
  statusCounts: Record<'verified' | 'verified_none' | 'unverified_missing', number>
  criticalIds?: Set<string>
  focusId: string | null
}) {
  const graphShellRef = useRef<HTMLDivElement>(null)
  const { theme } = useTheme()
  const highlight = useMemo(() => (selected ? new Set([selected]) : undefined), [selected])
  const graphColors = useMemo(
    () =>
      theme === 'dark'
        ? {
            default: '#64748b',
            completed: '#14b8a6',
            remaining: '#f59e0b',
            inprogress: '#818cf8',
            bottleneck: '#f87171',
            text: '#f8fafc',
            outline: '#020617',
            edge: '#94a3b8',
            canvas: '#09090b',
          }
        : {
            default: '#64748b',
            completed: '#0f766e',
            remaining: '#d97706',
            inprogress: '#4f46e5',
            bottleneck: '#dc2626',
            text: '#0f172a',
            outline: '#f8fafc',
            edge: '#475569',
            canvas: '#f4f4f5',
          },
    [theme],
  )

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
      criticalPathIds: criticalIds,
      statusById,
      focusId: selected,
      authoritativeEdgesOnly: true,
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
            shape: 'round-rectangle',
            'text-valign': 'center',
            'text-halign': 'center',
            'font-size': '11px',
            'font-weight': 600,
            'text-wrap': 'wrap',
            'text-max-width': '128px',
            width: 'label',
            height: 'label',
            padding: '10px',
            'background-color': graphColors.default,
            color: graphColors.text,
            'text-outline-width': 0,
            'border-width': 1,
            'border-color': graphColors.edge,
          },
        },
        { selector: 'node.status-completed', style: { 'background-color': graphColors.completed } },
        { selector: 'node.status-remaining', style: { 'background-color': graphColors.remaining } },
        { selector: 'node.status-inprogress', style: { 'background-color': graphColors.inprogress } },
        {
          selector: 'node.status-bottleneck',
          style: { 'background-color': graphColors.bottleneck, 'border-width': 2, 'border-color': '#fef08a' },
        },
        {
          selector: 'node.highlight',
          style: { 'border-width': 3, 'border-color': '#fbbf24' },
        },
        {
          selector: 'node.critical-path',
          style: { 'border-width': 3, 'border-color': '#e11d48' },
        },
        {
          selector: 'edge',
          style: {
            width: 2.5,
            'line-color': graphColors.edge,
            'target-arrow-color': graphColors.edge,
            'target-arrow-shape': 'triangle',
            'curve-style': 'bezier',
            'arrow-scale': 1.35,
          },
        },
      ],
      layout: {
        name: 'breadthfirst',
        directed: true,
        padding: 32,
        spacingFactor: courses.length < 12 ? 1.1 : 1.45,
        avoidOverlap: true,
        nodeDimensionsIncludeLabels: true,
      },
    })
    cy.on('tap', 'node', (evt) => setSelected(evt.target.id()))
    cy.ready(() => {
      cy.fit(undefined, courses.length < 8 ? 24 : 40)
      cy.minZoom(courses.length < 6 ? 0.65 : 0.2)
    })
    cyRef.current = cy
    return () => {
      cy.destroy()
      cyRef.current = null
    }
  }, [courses, highlight, criticalIds, statusById, selected, containerRef, cyRef, setSelected, graphColors])

  const zoom = (factor: number) => cyRef.current?.zoom(cyRef.current.zoom() * factor)
  const fit = () => cyRef.current?.fit(undefined, 40)
  const resetView = () => {
    cyRef.current?.zoom(1)
    cyRef.current?.center()
  }
  const toggleFullscreen = async () => {
    const el = graphShellRef.current
    if (!el) return
    if (document.fullscreenElement) await document.exitFullscreen()
    else await el.requestFullscreen()
  }

  const filteredOrder = order?.filter((id) => {
    if (!topoFilter.trim()) return true
    const c = allCourses.find((x) => x.id === id)
    const q = topoFilter.toLowerCase()
    return (c?.code ?? id).toLowerCase().includes(q) || (c?.title ?? '').toLowerCase().includes(q)
  })

  const downstream = focusId ? downstreamCourseIds(allCourses, focusId) : []

  return (
    <>
      <PageHeader
        title="Prerequisite Explorer"
        description="Explore prerequisite chains for your active pathway, a department, or a single course. The full catalog is not drawn at once."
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
        <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">
          Catalog prerequisite coverage: {statusCounts.verified} verified · {statusCounts.verified_none} verified as
          having none · {statusCounts.unverified_missing} not verified in source data. The graph draws only catalog-verified
          prerequisite links.
        </p>
        <p className="mt-1 text-xs text-zinc-500">
          Showing {courses.length} course{courses.length === 1 ? '' : 's'} in this subgraph.
          {focusId && downstream.length ? (
            <span className="ml-1">
              Downstream unlocks from focus: {downstream.length} course(s).
            </span>
          ) : null}
        </p>
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          {(
            [
              ['graph', 'Verified graph'],
              ['verified_none', `No prerequisites verified (${verifiedNoneList.length})`],
              ['unverified', `Not verified (${unverifiedList.length})`],
              ['list', 'Table / list'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`rounded-lg border px-3 py-1 text-xs ${
                contentTab === id ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/30' : 'border-zinc-300 dark:border-zinc-600'
              }`}
              onClick={() => setContentTab(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </Card>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card
          title={
            contentTab === 'graph'
              ? 'Graph'
              : contentTab === 'verified_none'
                ? 'No prerequisites (verified)'
                : contentTab === 'unverified'
                  ? 'Prerequisite data unverified'
                  : 'Course list'
          }
          className="lg:col-span-2"
        >
          {contentTab === 'graph' ? (
            <>
              <div className="mb-2 flex flex-wrap gap-1.5" role="toolbar" aria-label="Graph view controls">
                <button type="button" className="tpl-btn-secondary px-2 py-1 text-xs" onClick={() => zoom(1.2)}>
                  Zoom in
                </button>
                <button type="button" className="tpl-btn-secondary px-2 py-1 text-xs" onClick={() => zoom(0.85)}>
                  Zoom out
                </button>
                <button type="button" className="tpl-btn-secondary px-2 py-1 text-xs" onClick={fit}>
                  Fit graph
                </button>
                <button type="button" className="tpl-btn-secondary px-2 py-1 text-xs" onClick={resetView}>
                  Reset view
                </button>
                <button
                  type="button"
                  className="tpl-btn-secondary px-2 py-1 text-xs"
                  onClick={() => void toggleFullscreen()}
                >
                  Fullscreen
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
                <div ref={graphShellRef} className="rounded-lg border border-zinc-200 dark:border-zinc-700">
                  <div
                    ref={containerRef}
                    className="h-[min(560px,70vh)] w-full bg-zinc-100 dark:bg-zinc-950"
                  />
                </div>
              )}
            </>
          ) : contentTab === 'verified_none' ? (
            <ul className="max-h-[540px] list-disc overflow-auto pl-5 text-sm">
              {verifiedNoneList.map((c) => (
                <li key={c.id}>
                  {c.code} — {c.title}{' '}
                  <span className="text-xs text-teal-800 dark:text-teal-200">({prerequisiteStatusLabel(c.prerequisite_status)})</span>
                </li>
              ))}
              {disconnected.length ? (
                <li className="mt-2 list-none text-xs text-zinc-500">
                  Isolated verified-none in graph: {disconnected.map((c) => c.code).join(', ')}
                </li>
              ) : null}
            </ul>
          ) : contentTab === 'unverified' ? (
            <ul className="max-h-[540px] list-disc overflow-auto pl-5 text-sm">
              {unverifiedList.slice(0, 500).map((c) => (
                <li key={c.id}>
                  {c.code} — {c.title}{' '}
                  <span className="text-xs text-amber-800 dark:text-amber-200">
                    ({prerequisiteStatusLabel(c.prerequisite_status)})
                  </span>
                </li>
              ))}
              {unverifiedList.length > 500 ? (
                <li className="list-none text-xs text-zinc-500">…and {unverifiedList.length - 500} more</li>
              ) : null}
            </ul>
          ) : (
            <div className="max-h-[540px] overflow-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-200 dark:border-zinc-700">
                    <th className="py-1 pr-2">Code</th>
                    <th className="py-1">Title</th>
                    <th className="py-1">Credits</th>
                    <th className="py-1">Prereq data</th>
                  </tr>
                </thead>
                <tbody>
                  {courses.map((c) => (
                    <tr key={c.id} className="border-b border-zinc-100 dark:border-zinc-800">
                      <td className="py-1 pr-2 font-mono">{c.code}</td>
                      <td className="py-1">{c.title}</td>
                      <td className="py-1 tabular-nums">{c.credits ?? 'Unverified'}</td>
                      <td className="py-1 text-[10px] leading-tight">{prerequisiteStatusLabel(c.prerequisite_status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {selected ? (
            <div className="mt-3 rounded-lg border border-teal-200 bg-teal-50/80 p-3 text-sm dark:border-teal-900 dark:bg-teal-950/30">
              <p className="tpl-label">Selected course</p>
              <p className="mt-1 font-medium">
                <CourseLabel courses={allCourses} courseId={selected} />
              </p>
              {(() => {
                const c = allCourses.find((x) => x.id === selected)
                return c ? (
                  <dl className="mt-2 grid gap-1 text-xs tpl-muted sm:grid-cols-2">
                    <div>
                      <dt className="font-medium text-zinc-700 dark:text-zinc-300">Credits</dt>
                      <dd className="tabular-nums">{c.credits ?? 'Unverified'}</dd>
                    </div>
                    <div>
                      <dt className="font-medium text-zinc-700 dark:text-zinc-300">Prerequisite data</dt>
                      <dd>{prerequisiteStatusLabel(c.prerequisite_status)}</dd>
                    </div>
                  </dl>
                ) : null
              })()}
              {criticalIds && criticalIds.size > 1 ? (
                <p className="mt-2 text-xs text-rose-700 dark:text-rose-300">
                  Critical path: {criticalIds.size} nodes (rose border).
                </p>
              ) : null}
            </div>
          ) : null}
          {focusId && downstream.length ? (
            <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">
              Unlocks:{' '}
              {downstream
                .slice(0, 8)
                .map((id) => allCourses.find((c) => c.id === id)?.code ?? id)
                .join(', ')}
              {downstream.length > 8 ? ` +${downstream.length - 8} more` : ''}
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
            <label className="mb-2 block text-xs">
              Search order
              <input
                type="search"
                className="mt-1 w-full rounded border border-zinc-300 px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950"
                value={topoFilter}
                onChange={(e) => setTopoFilter(e.target.value)}
                placeholder="Filter by code or title"
              />
            </label>
            {order && filteredOrder ? (
              <ol className="max-h-64 list-decimal pl-5 text-xs">
                {filteredOrder.map((id) => {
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