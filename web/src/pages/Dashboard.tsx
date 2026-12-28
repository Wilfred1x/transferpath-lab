import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { useProfile } from '../context/ProfileContext'
import { DataGate } from '../components/DataGate'
import { formatSavedTimestamp, formatPathwayHeadline } from '../lib/formatLabels'
import { runDegreeAudit } from '../engine/degreeAudit'
import { degreeAuditInput } from '../engine/auditContext'

export function Dashboard() {
  const { dashboard, activeProfile, setActiveProfileId, deleteProfile, importJson, exportJson, resetStorage, createBlankProfile, upsertProfile } =
    useProfile()
  const fileRef = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<string | null>(null)

  return (
  <DataGate>
    {(data) => (
    <>
      <PageHeader
        title="Overview"
        description="Actionable summary for the active academic profile. Partial pathway progress only — not full associate-degree completion. Data stays in your browser unless you export JSON."
      />
      {message ? (
        <p className="mb-4 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-sm dark:border-teal-800 dark:bg-teal-950/30">
          {message}
        </p>
      ) : null}
      {activeProfile ? (
        <Card title="Academic overview" className="mb-4">
          {(() => {
            const pw = data.pathways.find((p) => p.id === activeProfile.pathwayId)
            const dest = data.institutions.find((i) => i.id === activeProfile.destinationInstitutionId)
            const audit = activeProfile.pathwayId ? runDegreeAudit(degreeAuditInput(data, activeProfile)) : null
            const planned = activeProfile.plannedTerms?.flatMap((t) => t.courseIds).length ?? 0
            return (
              <>
                <p className="text-sm">
                  <strong>{activeProfile.label}</strong>
                  {activeProfile.synthetic ? (
                    <span className="ml-2 text-xs text-amber-800 dark:text-amber-200">(synthetic demo)</span>
                  ) : null}
                </p>
                <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs uppercase text-zinc-500">Destination</dt>
                    <dd>{dest?.name ?? 'Not set'}</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase text-zinc-500">Pathway map</dt>
                    <dd>{pw ? formatPathwayHeadline(pw, data.institutions) : 'Not selected'}</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase text-zinc-500">Earned degree credits</dt>
                    <dd>{audit?.totalCreditsCompleted ?? 0} (passing, college-level)</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase text-zinc-500">Mapped requirements remaining</dt>
                    <dd>{audit?.remainingCourseIds.length ?? '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase text-zinc-500">Planned courses (local plan)</dt>
                    <dd>{planned}</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase text-zinc-500">Verification</dt>
                    <dd>
                      {audit && (!audit.destinationPathwayCompatibility.compatible || audit.equivalencySuppressed)
                        ? 'Destination/pathway mismatch — transfer equivalencies suppressed'
                        : 'Using bundled catalog rows; 324/333 prerequisites unverified'}
                    </dd>
                  </div>
                </dl>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link
                    to="/profile"
                    className="rounded-md bg-teal-800 px-3 py-1.5 text-sm text-white dark:bg-teal-700"
                  >
                    Edit profile
                  </Link>
                  <Link to="/semester-planner" className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-600">
                    Review semester plan
                  </Link>
                  <Link to="/transfer-tracker" className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-600">
                    Transfer requirements
                  </Link>
                </div>
              </>
            )
          })()}
        </Card>
      ) : null}
      <details className="mb-4 rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <summary className="cursor-pointer text-sm font-medium">Profile management (import, export, delete)</summary>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Saved profiles">
          {dashboard.profiles.length === 0 ? (
            <p className="text-sm text-zinc-600 dark:text-zinc-300">No saved profiles yet.</p>
          ) : (
            <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {dashboard.profiles.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                  <div>
                    <button
                      type="button"
                      className={`text-left font-medium ${dashboard.activeProfileId === p.id ? 'text-teal-700 dark:text-teal-400' : ''}`}
                      onClick={() => setActiveProfileId(p.id)}
                    >
                      {p.label}
                      {p.synthetic ? ' (synthetic)' : ''}
                    </button>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">{p.completedCourseIds.length} courses completed</p>
                  </div>
                  <button
                    type="button"
                    className="text-xs text-red-700 underline dark:text-red-400"
                    onClick={() => {
                      if (!window.confirm(`Delete profile "${p.label}" from this browser?`)) return
                      deleteProfile(p.id)
                      setMessage('Profile deleted.')
                    }}
                  >
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            className="mt-3 rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-600"
            onClick={() => {
              const p = createBlankProfile()
              p.label = 'New profile'
              upsertProfile(p)
              setMessage('Blank profile created.')
            }}
          >
            New profile
          </button>
        </Card>
        <Card title="Import / export">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="rounded-lg bg-zinc-800 px-3 py-2 text-sm text-white dark:bg-zinc-100 dark:text-zinc-900"
              onClick={() => {
                void navigator.clipboard.writeText(exportJson())
                setMessage('Dashboard JSON copied to clipboard.')
              }}
            >
              Copy export JSON
            </button>
            <button
              type="button"
              className="rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-600"
              onClick={() => fileRef.current?.click()}
            >
              Import JSON file
            </button>
            <button
              type="button"
              className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-800 dark:border-red-800 dark:text-red-300"
              onClick={() => {
                if (window.confirm('Delete all dashboard data from this browser?')) {
                  resetStorage()
                  setMessage('Local dashboard cleared.')
                }
              }}
            >
              Delete all local data
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              if (!file) return
              const text = await file.text()
              try {
                importJson(text)
                setMessage('Import successful.')
              } catch {
                setMessage('Import failed: invalid JSON.')
              }
            }}
          />
          <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">Last updated: {formatSavedTimestamp(dashboard.updatedAt)}</p>
        </Card>
      </div>
      </details>
    </>
    )}
  </DataGate>
  )
}