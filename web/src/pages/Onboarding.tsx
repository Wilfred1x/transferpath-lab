import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { DataGate } from '../components/DataGate'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { CourseLabel } from '../components/CourseLabel'
import { useProfile } from '../context/ProfileContext'
import { formatPathwayHeadline } from '../lib/formatLabels'
import { loadOnboardingDraft, saveOnboardingDraft, clearOnboardingDraft } from '../lib/storage'
import type { AcademicProfile } from '../types/data'
import { subjectPrefix } from '../engine/prerequisiteGraph'

const STEPS = [
  'Profile name',
  'Current program (optional)',
  'Transfer destination & pathway (optional)',
  'Completed courses & grades',
  'Review pathways',
  'Your Overview dashboard',
] as const

export function Onboarding() {
  const navigate = useNavigate()
  const { upsertProfile, createBlankProfile } = useProfile()
  const [step, setStep] = useState(0)
  const [draft, setDraft] = useState(() => loadOnboardingDraft() ?? { step: 0, profile: createBlankProfile() })
  const profile = draft.profile

  const setProfile = (patch: Partial<AcademicProfile>) => {
    const next = { ...profile, ...patch }
    setDraft({ step, profile: next })
    saveOnboardingDraft({ step, profile: next })
  }

  const persistStep = (nextStep: number) => {
    setStep(nextStep)
    saveOnboardingDraft({ step: nextStep, profile })
  }

  return (
    <DataGate>
      {(data) => {
        const originPrograms = (() => {
          const s = new Set<string>()
          for (const pw of data.pathways) {
            if (pw.origin_program?.trim()) s.add(pw.origin_program.trim())
          }
          return [...s].sort()
        })()

        const filteredPathways = data.pathways.filter((p) => {
          if (profile.destinationInstitutionId && p.destination_institution_id !== profile.destinationInstitutionId) {
            return false
          }
          return true
        })

        const finish = () => {
          const label = profile.label.trim() || profile.name.trim() || 'My academic profile'
          const finalProfile: AcademicProfile = {
            ...profile,
            label,
            synthetic: false,
            name: profile.name.trim() || label,
          }
          upsertProfile(finalProfile)
          clearOnboardingDraft()
          navigate('/')
        }

        return (
          <>
            <PageHeader
              title="Create your academic profile"
              description="Guided setup for a personal profile stored only in this browser. You can skip optional steps and return anytime from Academic Profile."
            />
            <ol className="mb-4 flex flex-wrap gap-2 text-xs" aria-label="Onboarding steps">
              {STEPS.map((label, i) => (
                <li
                  key={label}
                  className={`rounded-full px-2.5 py-1 ${
                    i === step
                      ? 'bg-teal-700 font-medium text-white'
                      : i < step
                        ? 'bg-teal-100 text-teal-900 dark:bg-teal-950 dark:text-teal-200'
                        : 'border border-zinc-300 text-zinc-600 dark:border-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  {i + 1}. {label}
                </li>
              ))}
            </ol>

            {step === 0 ? (
              <Card title="Step 1 — Profile name">
                <label className="block text-sm">
                  What should we call this profile?
                  <input
                    className="mt-1 w-full rounded border border-zinc-300 px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950"
                    value={profile.label}
                    onChange={(e) => setProfile({ label: e.target.value })}
                    placeholder="e.g. My BHCC plan"
                  />
                </label>
                <label className="mt-3 block text-sm">
                  Your display name (optional)
                  <input
                    className="mt-1 w-full rounded border border-zinc-300 px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950"
                    value={profile.name}
                    onChange={(e) => setProfile({ name: e.target.value })}
                  />
                </label>
                <p className="mt-2 text-xs tpl-muted">Personal profiles are never mixed with synthetic demo students.</p>
              </Card>
            ) : null}

            {step === 1 ? (
              <Card title="Step 2 — Current BHCC program (optional)">
                <label className="block text-sm">
                  Program (from documented pathway origin labels)
                  <select
                    className="mt-1 w-full rounded border border-zinc-300 px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950"
                    value={profile.notes.includes('program:') ? profile.notes.split('program:')[1]?.split('\n')[0]?.trim() ?? '' : ''}
                    onChange={(e) => {
                      const prog = e.target.value
                      setProfile({
                        notes: prog ? `program:${prog}\n${profile.notes.replace(/^program:.*\n?/, '')}`.trim() : profile.notes.replace(/^program:.*\n?/, '').trim(),
                      })
                    }}
                  >
                    <option value="">— skip / not sure —</option>
                    {originPrograms.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </label>
              </Card>
            ) : null}

            {step === 2 ? (
              <Card title="Step 3 — Intended transfer destination & pathway (optional)">
                <label className="block text-sm">
                  Destination institution
                  <select
                    className="mt-1 w-full rounded border border-zinc-300 px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950"
                    value={profile.destinationInstitutionId ?? ''}
                    onChange={(e) =>
                      setProfile({
                        destinationInstitutionId: e.target.value || null,
                        pathwayId:
                          profile.pathwayId &&
                          data.pathways.find((p) => p.id === profile.pathwayId)?.destination_institution_id ===
                            (e.target.value || null)
                            ? profile.pathwayId
                            : null,
                      })
                    }
                  >
                    <option value="">— none selected —</option>
                    {data.institutions
                      .filter((i) => i.id !== 'bhcc')
                      .map((i) => (
                        <option key={i.id} value={i.id}>
                          {i.name}
                        </option>
                      ))}
                  </select>
                </label>
                <label className="mt-3 block text-sm">
                  Documented pathway map (optional)
                  <select
                    className="mt-1 w-full rounded border border-zinc-300 px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950"
                    value={profile.pathwayId ?? ''}
                    onChange={(e) => {
                      const id = e.target.value || null
                      const pw = id ? data.pathways.find((p) => p.id === id) : null
                      setProfile({
                        pathwayId: id,
                        destinationInstitutionId: pw?.destination_institution_id ?? profile.destinationInstitutionId,
                      })
                    }}
                  >
                    <option value="">— select later —</option>
                    {filteredPathways.map((pw) => (
                      <option key={pw.id} value={pw.id}>
                        {formatPathwayHeadline(pw, data.institutions)}
                      </option>
                    ))}
                  </select>
                </label>
                <p className="mt-2 text-xs tpl-muted">No destination is chosen by default. MIT and other schools without a bundled map stay unassigned until you select them.</p>
              </Card>
            ) : null}

            {step === 3 ? (
              <Card title="Step 4 — Completed courses & grades">
                <p className="mb-2 text-sm tpl-muted">
                  Mark courses you have <strong>successfully completed</strong> with passing grades. Search by code or title.
                </p>
                <OnboardingCoursePicker
                  courses={data.courses}
                  profile={profile}
                  onChange={(completedCourseIds, grades) => setProfile({ completedCourseIds, grades })}
                />
              </Card>
            ) : null}

            {step === 4 ? (
              <Card title="Step 5 — Available transfer pathways">
                {profile.destinationInstitutionId ? (
                  <ul className="space-y-2 text-sm">
                    {filteredPathways.slice(0, 12).map((pw) => (
                      <li key={pw.id}>
                        <button
                          type="button"
                          className={`w-full rounded-lg border px-3 py-2 text-left ${
                            profile.pathwayId === pw.id
                              ? 'border-teal-600 bg-teal-50 dark:border-teal-500 dark:bg-teal-950/40'
                              : 'border-zinc-200 dark:border-zinc-700'
                          }`}
                          onClick={() => setProfile({ pathwayId: pw.id })}
                        >
                          {formatPathwayHeadline(pw, data.institutions)}
                        </button>
                      </li>
                    ))}
                    {!filteredPathways.length ? (
                      <li className="text-zinc-500">No documented pathways in the dataset for this destination.</li>
                    ) : null}
                  </ul>
                ) : (
                  <p className="text-sm tpl-muted">
                    Pick a destination in step 3 to filter pathways, or skip and browse all maps in{' '}
                    <Link className="underline" to="/pathways">
                      Pathway Builder
                    </Link>
                    .
                  </p>
                )}
              </Card>
            ) : null}

            {step === 5 ? (
              <Card title="Step 6 — Ready for your Overview">
                <p className="text-sm">
                  Profile <strong>{profile.label || 'My academic profile'}</strong> will be saved locally with{' '}
                  <strong>{profile.completedCourseIds.length}</strong> completed course
                  {profile.completedCourseIds.length === 1 ? '' : 's'}.
                </p>
                <p className="mt-2 text-sm tpl-muted">
                  Mapped pathway progress uses mandatory requirement groups (including &ldquo;choose one&rdquo; course options), not
                  raw course counts alone.
                </p>
                <button type="button" className="mt-4 tpl-btn-primary" onClick={finish}>
                  Open my Overview dashboard
                </button>
              </Card>
            ) : null}

            <div className="mt-4 flex flex-wrap gap-2">
              {step > 0 ? (
                <button type="button" className="tpl-btn-secondary" onClick={() => persistStep(step - 1)}>
                  Back
                </button>
              ) : null}
              {step < STEPS.length - 1 ? (
                <button type="button" className="tpl-btn-primary" onClick={() => persistStep(step + 1)}>
                  {step >= 1 && step <= 4 ? 'Continue (optional fields skippable)' : 'Continue'}
                </button>
              ) : null}
              <button
                type="button"
                className="text-sm text-zinc-600 underline dark:text-zinc-400"
                onClick={() => {
                  upsertProfile({ ...profile, synthetic: false, label: profile.label || 'My academic profile' })
                  clearOnboardingDraft()
                  navigate('/')
                }}
              >
                Save now & skip remaining steps
              </button>
            </div>
          </>
        )
      }}
    </DataGate>
  )
}

function OnboardingCoursePicker({
  courses,
  profile,
  onChange,
}: {
  courses: import('../types/data').Course[]
  profile: AcademicProfile
  onChange: (completedCourseIds: string[], grades: Record<string, string>) => void
}) {
  const [q, setQ] = useState('')
  const filtered = courses.filter((c) => {
    const query = q.trim().toLowerCase()
    if (!query) return subjectPrefix(c.code) === 'ECO' || subjectPrefix(c.code) === 'MAT'
    return c.code.toLowerCase().includes(query) || c.title.toLowerCase().includes(query)
  })

  return (
    <>
      <input
        className="mb-2 w-full rounded border border-zinc-300 px-2 py-1 text-sm dark:border-zinc-600 dark:bg-zinc-950"
        placeholder="Search course code or title…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <ul className="max-h-64 space-y-1 overflow-y-auto text-sm">
        {filtered.slice(0, 40).map((c) => {
          const done = profile.completedCourseIds.includes(c.id)
          return (
            <li key={c.id} className="flex flex-wrap items-center gap-2">
              <label className="flex min-w-0 flex-1 items-center gap-2">
                <input
                  type="checkbox"
                  checked={done}
                  onChange={() => {
                    const set = new Set(profile.completedCourseIds)
                    const grades = { ...profile.grades }
                    if (set.has(c.id)) {
                      set.delete(c.id)
                      delete grades[c.id]
                    } else {
                      set.add(c.id)
                      grades[c.id] = grades[c.id] ?? 'B'
                    }
                    onChange([...set], grades)
                  }}
                />
                <CourseLabel courses={courses} courseId={c.id} />
              </label>
              {done ? (
                <select
                  className="rounded border border-zinc-300 px-1 py-0.5 text-xs dark:border-zinc-600 dark:bg-zinc-950"
                  value={profile.grades[c.id] ?? 'B'}
                  onChange={(e) => onChange(profile.completedCourseIds, { ...profile.grades, [c.id]: e.target.value })}
                  aria-label={`Grade for ${c.code}`}
                >
                  {['A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D', 'F', 'W'].map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              ) : null}
            </li>
          )
        })}
      </ul>
    </>
  )
}