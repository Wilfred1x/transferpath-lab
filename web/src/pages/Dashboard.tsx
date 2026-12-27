import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { useProfile } from '../context/ProfileContext'
import { DataGate } from '../components/DataGate'
import { formatSavedTimestamp, formatPathwayHeadline, formatAuditScope } from '../lib/formatLabels'
import { runDegreeAudit } from '../engine/degreeAudit'
import { scheduleCourses } from '../engine/scheduler'
import { ScheduleFeasibilityBadge, conditionalFeasibilityNote } from '../components/ScheduleFeasibilityBadge'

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
        title="Dashboard"
        description="Profiles and preferences are stored in your browser localStorage only. Export JSON for backup; nothing is sent to a server."
      />
      {message ? (
        <p className="mb-4 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-sm dark:border-teal-800 dark:bg-teal-950/30">
          {message}
        </p>
      ) : null}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Saved profiles">
          {dashboard.profiles.length === 0 ? (
            <p className="text-sm text-zinc-600">No saved profiles yet.</p>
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
                    <p className="text-xs text-zinc-500">{p.completedCourseIds.length} courses completed</p>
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
          <p className="mt-3 text-xs text-zinc-500">Last updated: {formatSavedTimestamp(dashboard.updatedAt)}</p>
        </Card>
      </div>
      {activeProfile ? (
        <Card title="Active profile summary" className="mt-4">
          <p className="text-sm">
            <strong>{activeProfile.label}</strong> — {activeProfile.name || 'No name set'}
          </p>
          <p className="mt-2 text-sm text-zinc-600">
            {(() => {
              const pw = data.pathways.find((p) => p.id === activeProfile.pathwayId)
              const audit = activeProfile.pathwayId
                ? runDegreeAudit({
                    completedCourseIds: new Set(activeProfile.completedCourseIds),
                    grades: activeProfile.grades,
                    pathwayDocumentId: activeProfile.pathwayId,
                    equivalencies: data.equivalencies,
                    courses: data.courses,
                    pathwayRequirements: data.pathwayRequirements,
                  })
                : null
              const pathwayLabel = pw
                ? formatPathwayHeadline(pw, data.institutions)
                : activeProfile.pathwayId ?? 'Pathway not set'
              const scopeLabel = audit ? formatAuditScope(audit.auditScope) : null
              const sched =
                audit && audit.remainingCourseIds.length
                  ? scheduleCourses(data.courses, audit.remainingCourseIds)
                  : null
              return (
                <>
                  Pathway: {pathwayLabel}
                  {scopeLabel ? <span className="ml-1 text-xs text-amber-800 dark:text-amber-200">({scopeLabel})</span> : null}
                  <br />
                  Destination: {activeProfile.destinationInstitutionId ?? 'not set'}
                  {sched?.feasible ? (
                    <p className="mt-2">
                      <ScheduleFeasibilityBadge
                        qualification={sched.feasibilityQualification}
                        unverifiedCount={sched.unverifiedPrereqCourseCount}
                        compact
                      />
                      {sched.unverifiedPrereqCourseCount > 0 ? (
                        <span className="mt-1 block text-xs text-amber-900 dark:text-amber-100">
                          {conditionalFeasibilityNote(sched.unverifiedPrereqCourseCount)}
                        </span>
                      ) : null}
                    </p>
                  ) : null}
                </>
              )
            })()}
          </p>
          <Link className="mt-3 inline-block text-sm text-teal-700 underline dark:text-teal-400" to="/profile">
            Edit academic profile
          </Link>
        </Card>
      ) : null}
    </>
    )}
  </DataGate>
  )
}