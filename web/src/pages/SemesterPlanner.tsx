import { useState } from 'react'
import { DataGate } from '../components/DataGate'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { CourseLabel } from '../components/CourseLabel'
import { ErrorAlert } from '../components/ErrorAlert'
import { useProfile } from '../hooks/useProfile'
import { runDegreeAudit } from '../engine/degreeAudit'
import { degreeAuditInput } from '../engine/auditContext'
import { passingCompletedSet } from '../engine/academicProgress'
import { validateSemesterPlan } from '../engine/planValidation'
import { scheduleCourses } from '../engine/scheduler'
import { buildPlannerHeuristicBanner } from '../engine/plannerHeuristic'
import type { Course, EquivalencyRecord, PlannedTerm } from '../types/data'
import { prerequisiteStatusLabel } from '../lib/prerequisiteStatus'
import { X } from 'lucide-react'
import { PathwayMismatchBanner } from '../components/PathwayMismatchBanner'
import { applyClearIncompatiblePathway, applySwitchDestinationToPathway } from '../lib/pathwayMismatchActions'
import { ProfileOnboardingCTA } from '../components/ProfileOnboardingCTA'

function newTerm(index: number): PlannedTerm {
  return { id: `term-${index}-${crypto.randomUUID()}`, label: `Term ${index + 1}`, courseIds: [] }
}

function SemesterPlannerInner({
  courses,
  equivalencies,
  pathwayRequirements,
  pathways,
  institutions,
}: {
  courses: Course[]
  equivalencies: EquivalencyRecord[]
  pathwayRequirements: import('../engine/requirementGroups').PathwayRequirementsFile
  pathways: import('../types/data').Pathway[]
  institutions: import('../types/data').Institution[]
}) {
  const { activeProfile, upsertProfile } = useProfile()
  const [dragCourseId, setDragCourseId] = useState<string | null>(null)
  const [focusedCourse, setFocusedCourse] = useState<string | null>(null)
  const [scheduleError, setScheduleError] = useState<string | null>(null)

  if (!activeProfile) {
    return (
      <>
        <PageHeader
          title="Semester Planning"
          description="Build a term-by-term schedule from your remaining pathway courses."
        />
        <ProfileOnboardingCTA title="Profile required for semester planning" />
      </>
    )
  }

  const maxCredits = activeProfile.maxCreditsPerTerm ?? 15
  const terms: PlannedTerm[] =
    activeProfile.plannedTerms?.length ? activeProfile.plannedTerms : [newTerm(0), newTerm(1)]

  const audit = runDegreeAudit(
    degreeAuditInput(
      { courses, equivalencies, pathwayRequirements, pathways, institutions, catalogNotice: '' },
      activeProfile,
    ),
  )
  const passingCompleted = passingCompletedSet(new Set(activeProfile.completedCourseIds), activeProfile.grades, {
    attemptsByCourse: activeProfile.gradeAttemptsByCourse,
  })

  const destinationInstitution =
    institutions.find((i) => i.id === activeProfile.destinationInstitutionId) ?? null
  const pathwayDestinationInstitution =
    institutions.find(
      (i) => i.id === audit.destinationPathwayCompatibility.pathwayDestinationInstitutionId,
    ) ?? null
  const planningSuppressed =
    audit.equivalencySuppressed ||
    audit.destinationPathwayCompatibility.reason === 'destination_pathway_mismatch'

  if (planningSuppressed) {
    return (
      <>
        <PageHeader
          title="Semester Planning"
          description="Term planning is unavailable when the selected destination institution does not match the active pathway map."
        />
        <PathwayMismatchBanner
          compatibility={audit.destinationPathwayCompatibility}
          destination={destinationInstitution}
          pathwayDestination={pathwayDestinationInstitution}
          onSwitchDestinationToPathway={() =>
            upsertProfile(
              applySwitchDestinationToPathway(
                activeProfile,
                audit.destinationPathwayCompatibility.pathwayDestinationInstitutionId,
              ),
            )
          }
          onClearPathway={() => upsertProfile(applyClearIncompatiblePathway(activeProfile))}
        />
        <div
          role="status"
          className="rounded-lg border border-amber-400 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100"
        >
          <p className="font-semibold">Planning suppressed</p>
          <p className="mt-2">
            Semester schedules and feasibility checks are tied to a verified pathway–destination pair. Change the
            destination to match the pathway map (or select a pathway aligned with MIT) before arranging remaining
            courses.
          </p>
        </div>
      </>
    )
  }

  const pool = audit.remainingCourseIds.filter((id) => !terms.some((t) => t.courseIds.includes(id)))
  const courseById = Object.fromEntries(courses.map((c) => [c.id, c]))

  const validation = validateSemesterPlan(
    courses,
    passingCompleted,
    terms.map((t) => t.courseIds),
    maxCredits,
  )
  const scheduledCount = terms.reduce((n, t) => n + t.courseIds.length, 0)
  const banner = buildPlannerHeuristicBanner({
    poolCount: pool.length,
    scheduledCount,
    issues: validation.issues,
    maxCreditsPerTerm: maxCredits,
    feasibilityQualification: validation.feasibilityQualification,
    unverifiedPrereqCourseCount: validation.unverifiedPrereqCourseCount,
  })

  const persistTerms = (next: PlannedTerm[]) => {
    upsertProfile({ ...activeProfile, plannedTerms: next })
  }

  const moveCourse = (courseId: string, toTermIndex: number) => {
    const next = terms.map((t) => ({ ...t, courseIds: t.courseIds.filter((c) => c !== courseId) }))
    if (toTermIndex >= 0 && toTermIndex < next.length) {
      next[toTermIndex] = { ...next[toTermIndex]!, courseIds: [...next[toTermIndex]!.courseIds, courseId] }
    }
    persistTerms(next)
  }

  const removeToPool = (courseId: string) => {
    persistTerms(terms.map((t) => ({ ...t, courseIds: t.courseIds.filter((c) => c !== courseId) })))
  }

  return (
    <>
      <PageHeader
        title="Interactive Semester Planner"
        description="Drag courses or use keyboard controls to arrange remaining pathway courses. Validates prerequisites and credit limits using catalog data only."
      />
      <div
        className={`mb-4 rounded-lg border px-3 py-2 text-sm ${
          banner.state === 'blocked'
            ? 'border-red-300 bg-red-50 dark:border-red-900 dark:bg-red-950/40'
            : banner.state === 'feasible'
              ? 'border-teal-300 bg-teal-50 dark:border-teal-900 dark:bg-teal-950/40'
              : banner.state === 'conditional'
                ? 'border-amber-300 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/40'
                : 'border-zinc-300 bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900'
        }`}
        role="status"
      >
        <p className="font-medium">{banner.message}</p>
        <details className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">
          <summary className="cursor-pointer font-medium text-zinc-700 dark:text-zinc-300">Planning assumptions</summary>
          <ul className="mt-1 list-disc pl-5">
            {banner.assumptions.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </details>
      </div>
      {!validation.valid ? (
        <ErrorAlert
          title="Plan has blocking issues"
          message={validation.issues
            .filter((i) => i.severity === 'error')
            .slice(0, 4)
            .map((i) => i.message)
            .join(' ')}
        />
      ) : null}
      <div className="mb-4 flex flex-wrap gap-2">
        <label className="text-sm">
          Max credits per term
          <input
            type="number"
            min={1}
            max={21}
            aria-label="Maximum credits per term"
            className="ml-2 w-16 rounded border border-zinc-300 px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950"
            value={maxCredits}
            onChange={(e) => upsertProfile({ ...activeProfile, maxCreditsPerTerm: Number(e.target.value) })}
          />
        </label>
        <button
          type="button"
          className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-600"
          onClick={() => persistTerms([...terms, newTerm(terms.length)])}
        >
          Add term
        </button>
        <button
          type="button"
          className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-600"
          onClick={() => {
            setScheduleError(null)
            if (!audit.remainingCourseIds.length) {
              setScheduleError('No remaining pathway courses to schedule.')
              return
            }
            const generated = scheduleCourses(courses, audit.remainingCourseIds, {
              maxCreditsPerTerm: maxCredits,
              completedCourseIds: [...passingCompleted],
              completedGrades: activeProfile.grades,
            })
            if (!generated.feasible) {
              const detail =
                generated.message ?? 'Prerequisites or credit limit make scheduling infeasible.'
              setScheduleError(
                `Cannot generate valid schedule: ${detail} Existing plan was not modified.`,
              )
              return
            }
            const nextTerms: PlannedTerm[] = generated.terms.map((t, idx) => ({
              ...newTerm(idx),
              label: idx % 2 === 0 ? `Term ${idx + 1} (Fall)` : `Term ${idx + 1} (Spring)`,
              courseIds: t.courseIds,
            }))
            const check = validateSemesterPlan(
              courses,
              passingCompleted,
              nextTerms.map((t) => t.courseIds),
              maxCredits,
            )
            if (!check.valid) {
              const blocking = check.issues
                .filter((i) => i.severity === 'error')
                .slice(0, 3)
                .map((i) => i.message)
                .join(' ')
              setScheduleError(
                `Generated schedule failed validation and was not saved: ${blocking || 'constraint violation.'}`,
              )
              return
            }
            persistTerms(nextTerms)
          }}
        >
          Generate Suggested Schedule
        </button>
      </div>
      {scheduleError ? (
        <div className="mb-4">
          <ErrorAlert title="Suggested schedule not applied" message={scheduleError} />
        </div>
      ) : null}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Courses to Schedule" className="lg:col-span-1">
          <ul className="space-y-1 text-sm" aria-label="Courses not yet placed in a term">
            {pool.map((id) => (
              <li key={id}>
                <button
                  type="button"
                  draggable
                  onDragStart={() => setDragCourseId(id)}
                  onDragEnd={() => setDragCourseId(null)}
                  onFocus={() => setFocusedCourse(id)}
                  className={`w-full rounded border px-2 py-1 text-left ${
                    focusedCourse === id
                      ? 'border-teal-600 ring-2 ring-teal-500'
                      : 'border-zinc-200 dark:border-zinc-700'
                  }`}
                  aria-grabbed={dragCourseId === id}
                >
                  <CourseLabel courses={courses} courseId={id} />
                  {courseById[id]?.prerequisite_status === 'verified_none' ? (
                    <span className="block text-[10px] text-teal-800 dark:text-teal-200">
                      {prerequisiteStatusLabel('verified_none')}
                    </span>
                  ) : courseById[id]?.prerequisite_status === 'unverified_missing' ? (
                    <span className="block text-[10px] text-amber-800 dark:text-amber-200">
                      {prerequisiteStatusLabel('unverified_missing')}
                    </span>
                  ) : null}
                </button>
                {focusedCourse === id ? (
                  <span className="mt-1 flex flex-wrap gap-1">
                    {terms.map((_, ti) => (
                      <button
                        key={ti}
                        type="button"
                        className="rounded bg-zinc-200 px-2 py-0.5 text-xs dark:bg-zinc-800"
                        onClick={() => moveCourse(id, ti)}
                      >
                        Move to term {ti + 1}
                      </button>
                    ))}
                  </span>
                ) : null}
              </li>
            ))}
            {!pool.length ? <li className="text-zinc-500">All remaining courses are scheduled.</li> : null}
          </ul>
        </Card>
        <div className="grid gap-3 lg:col-span-2 md:grid-cols-2">
          {terms.map((term, ti) => (
            <Card
              key={term.id}
              title={`${term.label} · ${validation.totalCreditsByTerm[ti] ?? 0} / ${maxCredits} credits`}
            >
              <div
                role="list"
                aria-label={`${term.label} courses`}
                className="min-h-[120px] rounded-lg border-2 border-dashed border-zinc-200 bg-zinc-50/50 p-2 dark:border-zinc-600 dark:bg-zinc-950/40"
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragCourseId) {
                    moveCourse(dragCourseId, ti)
                    setDragCourseId(null)
                  }
                }}
              >
                {term.courseIds.map((id) => (
                  <div
                    key={id}
                    className="mb-2 flex cursor-grab items-start gap-2 rounded-md border border-zinc-200 bg-white p-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
                    draggable
                    onDragStart={() => setDragCourseId(id)}
                    tabIndex={0}
                    onFocus={() => setFocusedCourse(id)}
                    role="listitem"
                  >
                    <div className="min-w-0 flex-1">
                      <CourseLabel courses={courses} courseId={id} />
                      {validation.issues
                        .filter((i) => i.courseId === id && i.termIndex === ti)
                        .map((issue, ii) => (
                          <p key={ii} className="mt-1 text-[11px] text-red-700 dark:text-red-300">
                            {issue.message}
                          </p>
                        ))}
                    </div>
                    <button
                      type="button"
                      className="rounded-md border border-zinc-300 p-1 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-800"
                      onClick={() => removeToPool(id)}
                      aria-label="Move course back to courses to schedule"
                    >
                      <X className="size-4" aria-hidden />
                    </button>
                  </div>
                ))}
                {!term.courseIds.length ? (
                  <p className="text-xs text-zinc-500">Drop courses here or use Move buttons.</p>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      </div>
      <ul className="mt-4 list-disc pl-5 text-xs text-zinc-600 dark:text-zinc-400">
        {validation.issues.map((issue, i) => (
          <li key={`${issue.courseId}-${i}`}>
            Term {issue.termIndex + 1}: {issue.message}
          </li>
        ))}
      </ul>
    </>
  )
}

export function SemesterPlanner() {
  return (
    <DataGate>
      {(data) => (
        <SemesterPlannerInner
          courses={data.courses}
          equivalencies={data.equivalencies}
          pathwayRequirements={data.pathwayRequirements}
          pathways={data.pathways}
          institutions={data.institutions}
        />
      )}
    </DataGate>
  )
}