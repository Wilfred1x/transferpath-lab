import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { useProfile } from '../hooks/useProfile'
import { DataGate } from '../components/DataGate'
import { formatSavedTimestamp, formatPathwayHeadline } from '../lib/formatLabels'
import { runDegreeAudit } from '../engine/degreeAudit'
import { degreeAuditInput } from '../engine/auditContext'

function OverviewMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="tpl-kpi">
      <p className="tpl-label">{label}</p>
      <p className="tpl-kpi-value">{value}</p>
    </div>
  )
}

function OverviewField({ label, value, badge }: { label: string; value: string; badge?: string }) {
  return (
    <div>
      <p className="tpl-label">{label}</p>
      <p className="mt-0.5 text-sm font-medium text-zinc-900 dark:text-zinc-50">
        {value}
        {badge ? (
          <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
            {badge}
          </span>
        ) : null}
      </p>
    </div>
  )
}

export function Dashboard() {
  const { dashboard, activeProfile, setActiveProfileId, deleteProfile, importJson, exportJson, resetStorage, createBlankProfile, upsertProfile } =
    useProfile()
  const fileRef = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<string | null>(null)

  return (
    <DataGate>
      {(data) => {
        const pw = activeProfile ? data.pathways.find((p) => p.id === activeProfile.pathwayId) : undefined
        const dest = activeProfile
          ? data.institutions.find((i) => i.id === activeProfile.destinationInstitutionId)
          : undefined
        const audit = activeProfile ? runDegreeAudit(degreeAuditInput(data, activeProfile)) : null
        const creditSummary = activeProfile
          ? {
              earned: audit?.totalCreditsCompleted ?? 0,
              attempted: audit?.totalCreditsAttempted ?? 0,
            }
          : null
        const groupProgress = audit?.mandatoryGroupProgress
        const mappedFraction = groupProgress?.fractionLabel ?? '—'
        const mappedPctLabel = groupProgress?.percentLabel ?? '—'
        const mappedPct = groupProgress?.percent ?? 0
        const progressUnavailable = groupProgress?.status === 'unavailable'
        const planned = activeProfile?.plannedTerms?.flatMap((t) => t.courseIds) ?? []
        const plannedCredits = planned.reduce(
          (n, id) => n + (data.courses.find((c) => c.id === id)?.credits ?? 0),
          0,
        )
        const blocking = audit
          ? [
              ...(!audit.destinationPathwayCompatibility.compatible
                ? ['Destination institution does not match the active pathway map.']
                : []),
              ...(audit.equivalencySuppressed
                ? ['Transfer equivalencies suppressed for this destination/pathway pair.']
                : []),
              ...(audit.remainingCourseIds.length > 0 && !planned.length
                ? ['Remaining mapped courses are not yet placed in a semester plan.']
                : []),
            ]
          : activeProfile
            ? ['Select a pathway to evaluate mapped requirements.']
            : []
        const nextActions = [
          activeProfile && !activeProfile.pathwayId
            ? { label: 'Choose a documented pathway', to: '/pathways', primary: true }
            : null,
          audit?.remainingCourseIds.length
            ? { label: 'Schedule remaining courses', to: '/semester-planner', primary: true }
            : null,
          { label: 'Compare universities & equivalencies', to: '/universities', primary: false },
          { label: 'Review prerequisite chains', to: '/prerequisites', primary: false },
        ].filter((x): x is { label: string; to: string; primary: boolean } => x != null)

        return (
          <>
            <PageHeader
              title="Overview"
              description="Mapped transfer-pathway progress and planning status for your active profile. This is not full associate-degree completion — only documented pathway maps in the bundled dataset."
            />
            {message ? (
              <p className="mb-4 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-sm text-teal-950 dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-100">
                {message}
              </p>
            ) : null}

            {!dashboard.profiles.length ? (
              <Card title="Welcome to TransferPath Lab" className="mb-4">
                <p className="mb-4 text-sm tpl-muted">
                  No academic profile is saved in this browser yet. Create a personal profile to track your courses, or explore a
                  fictional demo student without making it your own record.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Link to="/onboarding" className="tpl-btn-primary inline-flex">
                    Create My Academic Profile
                  </Link>
                  <Link to="/getting-started" className="tpl-btn-secondary inline-flex">
                    Explore a Demo
                  </Link>
                </div>
              </Card>
            ) : null}

            {!activeProfile && dashboard.profiles.length ? (
              <Card title="Select a profile" className="mb-4">
                <p className="text-sm tpl-muted">Choose an active profile from the sidebar or create another below.</p>
              </Card>
            ) : null}

            {activeProfile ? (
              <div className="mb-4 space-y-4">
                <header className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                  <OverviewField
                    label="Active profile"
                    value={activeProfile.label}
                    badge={activeProfile.synthetic ? 'Synthetic demo' : 'Personal'}
                  />
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <OverviewField label="Transfer destination" value={dest?.name ?? 'Not set'} />
                    <OverviewField
                      label="Mapped pathway"
                      value={pw ? formatPathwayHeadline(pw, data.institutions) : 'Not selected'}
                    />
                  </div>
                </header>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <OverviewMetric label="Mandatory groups satisfied" value={mappedFraction} />
                  <OverviewMetric label="Map progress (groups)" value={progressUnavailable ? 'Unavailable' : mappedPctLabel} />
                  <OverviewMetric label="Earned credits (passing)" value={String(creditSummary?.earned ?? 0)} />
                  <OverviewMetric label="Attempted credits" value={String(creditSummary?.attempted ?? 0)} />
                  <OverviewMetric label="Mapped courses remaining" value={String(audit?.remainingCourseIds.length ?? 0)} />
                  <OverviewMetric label="Planned courses" value={String(planned.length)} />
                  <OverviewMetric label="Planned credits" value={String(plannedCredits)} />
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                  <Card title="Mapped pathway progress">
                    <p className="mb-2 text-xs tpl-muted">
                      Mandatory <strong>requirement groups</strong> on the partial transfer-pathway map — not individual course
                      counts alone, and not full BHCC associate-degree completion.
                    </p>
                    {audit?.auditScopeNotice ? (
                      <p className="mb-3 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                        {audit.auditScopeNotice}
                      </p>
                    ) : null}
                    <OverviewField
                      label="Status"
                      value={
                        audit
                          ? progressUnavailable
                            ? 'Unavailable — select a documented pathway or resolve destination mismatch'
                            : `${audit.pathwayMappedComplete ? 'Complete' : 'In progress'} · ${mappedFraction} mandatory groups (${mappedPctLabel})`
                          : '—'
                      }
                    />
                    <div className="mt-3" aria-label="Mapped pathway requirement-group progress">
                      <div className="mb-1 flex justify-between text-xs tpl-muted">
                        <span>Mandatory groups satisfied</span>
                        <span className="tabular-nums">{progressUnavailable ? '—' : mappedPctLabel}</span>
                      </div>
                      <div className="tpl-progress-track">
                        <div
                          className="tpl-progress-fill"
                          style={{ width: `${progressUnavailable || mappedPct == null ? 0 : mappedPct}%` }}
                        />
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Link to="/degree-audit" className="tpl-btn-secondary">
                        Partial pathway audit
                      </Link>
                      <Link to="/profile" className="tpl-btn-secondary">
                        Edit academic record
                      </Link>
                    </div>
                  </Card>

                  <Card title="Local semester plan">
                    {planned.length ? (
                      <ul className="list-inside list-disc text-sm tpl-muted">
                        {activeProfile.plannedTerms?.map((t) => (
                          <li key={t.id}>
                            <span className="font-medium text-zinc-800 dark:text-zinc-200">{t.label}</span>:{' '}
                            {t.courseIds.length} course{t.courseIds.length === 1 ? '' : 's'}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm tpl-muted">No courses scheduled yet in your browser-local plan.</p>
                    )}
                    <p className="mt-2 text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                      {plannedCredits} credits in planned terms (catalog credits; not institutional billing).
                    </p>
                    <Link to="/semester-planner" className="mt-3 inline-block tpl-btn-primary">
                      Open semester planner
                    </Link>
                  </Card>
                </div>

                <Card title="Verification & outstanding items">
                  <ul className="list-inside list-disc space-y-1 text-sm tpl-muted">
                    {blocking.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                    {audit && audit.destinationPathwayCompatibility.compatible && !audit.equivalencySuppressed ? (
                      <li>Prerequisite rows in the bundled BHCC catalog mix verified and unverified sources — confirm before enrolling.</li>
                    ) : null}
                  </ul>
                </Card>

                <Card title="Prioritized next actions">
                  <ul className="flex flex-wrap gap-2">
                    {nextActions.map((a) => (
                      <li key={a.to}>
                        <Link to={a.to} className={a.primary ? 'tpl-btn-primary inline-flex' : 'tpl-btn-secondary inline-flex'}>
                          {a.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </Card>
              </div>
            ) : null}

            <details className="mb-4 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <summary className="cursor-pointer text-sm font-medium text-zinc-800 dark:text-zinc-200">
                Profile management (import, export, delete)
              </summary>
              <div className="mt-4 grid gap-4 lg:grid-cols-2">
                <Card title="Saved profiles">
                  {dashboard.profiles.length === 0 ? (
                    <p className="text-sm tpl-muted">No saved profiles yet.</p>
                  ) : (
                    <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
                      {dashboard.profiles.map((p) => (
                        <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                          <div>
                            <button
                              type="button"
                              className={`text-left font-medium ${dashboard.activeProfileId === p.id ? 'text-teal-700 dark:text-teal-300' : 'text-zinc-900 dark:text-zinc-100'}`}
                              onClick={() => setActiveProfileId(p.id)}
                            >
                              {p.label}
                              {p.synthetic ? ' (synthetic)' : ''}
                            </button>
                            <p className="text-xs text-zinc-500 dark:text-zinc-400">
                              {p.completedCourseIds.length} courses marked completed
                            </p>
                          </div>
                          <button
                            type="button"
                            className="text-xs text-red-700 underline dark:text-red-300"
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
                    className="mt-3 tpl-btn-secondary"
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
                    <button type="button" className="tpl-btn-secondary" onClick={() => fileRef.current?.click()}>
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
                  <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
                    Last updated: {formatSavedTimestamp(dashboard.updatedAt)}
                  </p>
                </Card>
              </div>
            </details>
          </>
        )
      }}
    </DataGate>
  )
}