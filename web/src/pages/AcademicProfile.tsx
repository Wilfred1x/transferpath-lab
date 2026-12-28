import { useMemo, useState } from 'react'
import { DataGate } from '../components/DataGate'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { CourseLabel } from '../components/CourseLabel'
import { useProfile } from '../context/ProfileContext'
import type { AcademicProfile } from '../types/data'
import { subjectPrefix } from '../engine/prerequisiteGraph'
import { formatPathwayHeadline } from '../lib/formatLabels'

const GRADE_OPTIONS = ['A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'F', 'I', 'INC', 'INCOMPLETE', 'P', 'W', ''] as const
const PAGE_SIZE = 25

export function AcademicProfilePage() {
  const { activeProfile, upsertProfile, dashboard, setActiveProfileId } = useProfile()

  return (
    <DataGate>
      {(data) => {
        if (!dashboard.profiles.length) {
          return (
            <PageHeader title="Academic Profile" description="Create a profile from the Dashboard or Getting Started first." />
          )
        }
        const profile = activeProfile ?? dashboard.profiles[0]!
        const update = (patch: Partial<AcademicProfile>) => upsertProfile({ ...profile, ...patch })

        const pathwayDest = profile.pathwayId
          ? data.pathways.find((p) => p.id === profile.pathwayId)?.destination_institution_id
          : null
        const destMismatch =
          pathwayDest &&
          profile.destinationInstitutionId &&
          pathwayDest !== profile.destinationInstitutionId

        return (
          <AcademicProfileEditor
            data={data}
            profile={profile}
            update={update}
            dashboard={dashboard}
            setActiveProfileId={setActiveProfileId}
            destMismatch={Boolean(destMismatch)}
            pathwayDest={pathwayDest}
          />
        )
      }}
    </DataGate>
  )
}

function AcademicProfileEditor({
  data,
  profile,
  update,
  dashboard,
  setActiveProfileId,
  destMismatch,
  pathwayDest,
}: {
  data: {
    courses: import('../types/data').Course[]
    pathways: import('../types/data').Pathway[]
    institutions: import('../types/data').Institution[]
  }
  profile: AcademicProfile
  update: (patch: Partial<AcademicProfile>) => void
  dashboard: import('../types/data').SavedDashboard
  setActiveProfileId: (id: string) => void
  destMismatch: boolean
  pathwayDest: string | null | undefined
}) {
  const [search, setSearch] = useState('')
  const [dept, setDept] = useState('')
  const [status, setStatus] = useState<'all' | 'completed' | 'remaining'>('all')
  const [page, setPage] = useState(0)

  const toggleCourse = (courseId: string) => {
    const set = new Set(profile.completedCourseIds)
    if (set.has(courseId)) set.delete(courseId)
    else set.add(courseId)
    update({ completedCourseIds: [...set] })
  }

  const departments = useMemo(() => {
    const s = new Set(data.courses.map((c) => subjectPrefix(c.code)))
    return [...s].sort()
  }, [data.courses])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
  return data.courses.filter((c) => {
      if (dept && subjectPrefix(c.code) !== dept) return false
      const done = profile.completedCourseIds.includes(c.id)
      if (status === 'completed' && !done) return false
      if (status === 'remaining' && done) return false
      if (q && !c.code.toLowerCase().includes(q) && !c.title.toLowerCase().includes(q)) return false
      return true
    })
  }, [data.courses, dept, profile.completedCourseIds, search, status])

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const pageRows = filtered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE)

  return (
    <>
      <PageHeader
        title="Academic Profile"
        description="Searchable course manager with department and completion filters. Data stays in localStorage."
      />
      <div className="mb-4 flex flex-wrap gap-2">
        {dashboard.profiles.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setActiveProfileId(p.id)}
            className={`rounded-full px-3 py-1 text-xs ${
              profile.id === p.id ? 'bg-teal-700 text-white' : 'border border-zinc-300 dark:border-zinc-600'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Identity">
          <label className="block text-sm">
            Profile label
            <input
              className="mt-1 w-full rounded border border-zinc-300 px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950"
              value={profile.label}
              onChange={(e) => update({ label: e.target.value })}
            />
          </label>
          <label className="mt-3 block text-sm">
            Display name
            <input
              className="mt-1 w-full rounded border border-zinc-300 px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950"
              value={profile.name}
              onChange={(e) => update({ name: e.target.value })}
            />
          </label>
          {profile.synthetic ? (
            <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">Synthetic demo profile</p>
          ) : null}
        </Card>
        <Card title="Transfer targets">
          <label className="block text-sm">
            Pathway
            <select
              className="mt-1 w-full rounded border border-zinc-300 px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950"
              value={profile.pathwayId ?? ''}
              onChange={(e) => update({ pathwayId: e.target.value || null })}
            >
              <option value="">— None —</option>
              {data.pathways.map((pw) => (
                <option key={pw.id} value={pw.id}>
                  {formatPathwayHeadline(pw, data.institutions)}
                </option>
              ))}
            </select>
          </label>
          <label className="mt-3 block text-sm">
            Destination institution
            <select
              className="mt-1 w-full rounded border border-zinc-300 px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950"
              value={profile.destinationInstitutionId ?? ''}
              onChange={(e) => update({ destinationInstitutionId: e.target.value || null })}
            >
              <option value="">— None —</option>
              {data.institutions.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name}
                </option>
              ))}
            </select>
          </label>
          {destMismatch ? (
            <p className="mt-2 text-sm text-amber-800 dark:text-amber-200">
              Destination ({profile.destinationInstitutionId}) does not match pathway default ({pathwayDest}). Advisors
              may need to verify articulation.
            </p>
          ) : null}
        </Card>
      </div>
      <Card title="Completed courses" className="mt-4">
        <div className="mb-3 flex flex-wrap gap-2 text-sm">
          <input
            type="search"
            className="min-w-[10rem] flex-1 rounded border border-zinc-300 px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950"
            placeholder="Search code or title"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(0)
            }}
          />
          <select
            className="rounded border border-zinc-300 px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950"
            value={dept}
            onChange={(e) => {
              setDept(e.target.value)
              setPage(0)
            }}
          >
            <option value="">All departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <select
            className="rounded border border-zinc-300 px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as typeof status)
              setPage(0)
            }}
          >
            <option value="all">All statuses</option>
            <option value="completed">Completed only</option>
            <option value="remaining">Not completed</option>
          </select>
        </div>
        <p className="mb-2 text-xs text-zinc-500">
          Showing {pageRows.length} of {filtered.length} matching courses (page {page + 1}/{pageCount})
        </p>
        <p className="mb-2 text-[11px] tpl-muted">
          Grades: passing marks earn credit; F/W/INC are attempted without credit; developmental rows follow catalog flags.
        </p>
        <table className="tpl-table w-full text-left text-sm">
          <thead>
            <tr>
              <th>Completed</th>
              <th>Course</th>
              <th>Grade</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.map((c) => (
              <tr key={c.id} className="border-b border-zinc-100 dark:border-zinc-800">
                <td className="py-2">
                  <input
                    type="checkbox"
                    checked={profile.completedCourseIds.includes(c.id)}
                    onChange={() => toggleCourse(c.id)}
                  />
                </td>
                <td>
                  <CourseLabel courses={data.courses} courseId={c.id} />
                </td>
                <td>
                  <select
                    className="rounded border border-zinc-300 px-1 text-sm dark:border-zinc-600 dark:bg-zinc-950"
                    value={profile.grades[c.id] ?? ''}
                    onChange={(e) => update({ grades: { ...profile.grades, [c.id]: e.target.value } })}
                  >
                    {GRADE_OPTIONS.map((g) => (
                      <option key={g || 'blank'} value={g}>
                        {g || '—'}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            className="rounded border px-2 py-1 text-xs disabled:opacity-40"
            disabled={page <= 0}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </button>
          <button
            type="button"
            className="rounded border px-2 py-1 text-xs disabled:opacity-40"
            disabled={page >= pageCount - 1}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </button>
        </div>
      </Card>
    </>
  )
}