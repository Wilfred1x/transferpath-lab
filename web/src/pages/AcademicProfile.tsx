import { DataGate } from '../components/DataGate'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { CourseLabel } from '../components/CourseLabel'
import { useProfile } from '../context/ProfileContext'
import type { AcademicProfile } from '../types/data'

export function AcademicProfilePage() {
  const { activeProfile, upsertProfile, dashboard, setActiveProfileId } = useProfile()

  return (
    <DataGate>
      {(data) => {
        if (!dashboard.profiles.length) {
          return (
            <>
              <PageHeader title="Academic Profile" description="Create a profile from the Dashboard or Getting Started first." />
            </>
          )
        }
        const profile = activeProfile ?? dashboard.profiles[0]!
        const update = (patch: Partial<AcademicProfile>) => upsertProfile({ ...profile, ...patch })

        const toggleCourse = (courseId: string) => {
          const set = new Set(profile.completedCourseIds)
          if (set.has(courseId)) set.delete(courseId)
          else set.add(courseId)
          update({ completedCourseIds: [...set] })
        }

        return (
          <>
            <PageHeader
              title="Academic Profile"
              description="Track completed BHCC courses and grades. Data stays in localStorage on your device."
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
                        {pw.name}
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
              </Card>
            </div>
            <Card title="Completed courses" className="mt-4">
              <div className="max-h-96 overflow-y-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-zinc-200 dark:border-zinc-700">
                      <th className="py-2">Done</th>
                      <th>Course</th>
                      <th>Grade</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.courses.map((c) => (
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
                          <input
                            className="w-16 rounded border border-zinc-300 px-1 dark:border-zinc-600 dark:bg-zinc-950"
                            value={profile.grades[c.id] ?? ''}
                            onChange={(e) =>
                              update({ grades: { ...profile.grades, [c.id]: e.target.value } })
                            }
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        )
      }}
    </DataGate>
  )
}