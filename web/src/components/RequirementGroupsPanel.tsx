import type { Course } from '../types/data'
import { CourseLabel, courseById } from './CourseLabel'
import { Card } from './Card'
import type { PathwayRequirementSpec, RequirementGroup } from '../engine/requirementGroups'
function satisfiedOneOf(group: RequirementGroup, completed: Set<string>): string | null {
  for (const cid of group.one_of ?? []) {
    if (completed.has(cid)) return cid
  }
  return null
}

function groupTitle(group: RequirementGroup, completed: Set<string>): { title: string; subtitle: string } {
  if (group.one_of?.length) {
    const n = group.choose_n ?? 1
    const opts = group.one_of.length
    const pick = satisfiedOneOf(group, completed)
    if (pick) {
      return {
        title: `Choose one of these courses (${n} of ${opts})`,
        subtitle: 'Satisfied via completed course below',
      }
    }
    return {
      title: `Choose one of these courses (${n} of ${opts})`,
      subtitle: `Choose ${n} remaining — complete any one option`,
    }
  }
  const needed = group.all_of ?? []
  const done = needed.every((id) => completed.has(id))
  return {
    title: needed.length > 1 ? `Complete all (${needed.length})` : 'Required course',
    subtitle: done ? 'Satisfied' : group.kind === 'RECOMMENDED' ? 'Recommended — not required for mapped audit' : 'Remaining',
  }
}

export function RequirementGroupsPanel({
  spec,
  courses,
  completedCourseIds,
}: {
  spec: PathwayRequirementSpec
  courses: Course[]
  completedCourseIds: Set<string>
}) {
  const mandatory = (spec.requirement_groups ?? []).filter((g) => g.kind === 'MANDATORY')
  const recommended = (spec.requirement_groups ?? []).filter((g) => g.kind === 'RECOMMENDED')

  return (
    <div className="space-y-4">
      {mandatory.map((group) => (
        <RequirementGroupCard key={group.id} group={group} courses={courses} completed={completedCourseIds} />
      ))}
      {recommended.length > 0 ? (
        <Card title="Recommended (not mandatory for pathway map)">
          <div className="space-y-3">
            {recommended.map((group) => (
              <RequirementGroupCard key={group.id} group={group} courses={courses} completed={completedCourseIds} compact />
            ))}
          </div>
        </Card>
      ) : null}
    </div>
  )
}

function RequirementGroupCard({
  group,
  courses,
  completed,
  compact,
}: {
  group: RequirementGroup
  courses: Course[]
  completed: Set<string>
  compact?: boolean
}) {
  const { title, subtitle } = groupTitle(group, completed)
  const isOr = Boolean(group.one_of?.length)
  const pick = isOr ? satisfiedOneOf(group, completed) : null

  return (
    <div
      className={`rounded-lg border p-4 ${
        isOr
          ? 'border-violet-200 bg-violet-50/80 dark:border-violet-900 dark:bg-violet-950/30'
          : 'border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-900'
      } ${compact ? 'p-3' : ''}`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h4 className="font-semibold text-violet-950 dark:text-violet-100">{title}</h4>
        <span className="text-xs text-zinc-600 dark:text-zinc-400">{subtitle}</span>
      </div>
      <ul className="mt-3 space-y-2 text-sm">
        {(group.one_of ?? group.all_of ?? []).map((cid) => {
          const done = completed.has(cid)
          const isChosenOr = isOr && pick === cid
          const isAltOr = isOr && pick && pick !== cid
          let status = done ? 'Completed' : 'Remaining'
          if (isChosenOr) status = 'Satisfied (your choice)'
          if (isAltOr) status = 'Alternative (OR — not needed)'
          if (!done && isOr && !pick) status = 'Option'
          return (
            <li
              key={cid}
              className={`flex flex-wrap items-center justify-between gap-2 rounded-md px-2 py-1 ${
                isChosenOr || (done && !isOr)
                  ? 'bg-teal-100/80 dark:bg-teal-950/40'
                  : isAltOr
                    ? 'opacity-60'
                    : ''
              }`}
            >
              <CourseLabel courses={courses} courseId={cid} />
              <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">{status}</span>
            </li>
          )
        })}
      </ul>
      {isOr && !pick ? (
        <p className="mt-2 text-xs text-violet-800 dark:text-violet-200">
          Complete one course above — they are alternatives, not cumulative requirements.
        </p>
      ) : null}
    </div>
  )
}

export function courseCodesJoined(group: RequirementGroup, courses: Course[]): string {
  const ids = group.one_of ?? group.all_of ?? []
  return ids
    .map((id) => courseById(courses, id)?.code ?? id)
    .join(' | ')
}