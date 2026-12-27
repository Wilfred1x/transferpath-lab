import type { Course, EquivalencyRecord } from '../types/data'
import { filterEquivalencies, sourceCoursesForPathway } from './equivalencies'

export const PATHWAY_EQ_ALIAS: Record<string, string> = {
  'map-bhcc-economics-liberal-arts-umass-amherst': 'pathway-econ-umass',
  'map-bhcc-math-concentration-umb': 'pathway-math-umb',
  'map-bhcc-business-transfer-umb': 'pathway-business-umb',
  'map-bhcc-biology-liberal-arts-umb': 'pathway-biology-umb',
  'map-bhcc-chemistry-liberal-arts-umb': 'pathway-chemistry-umb',
  'map-bhcc-communications-liberal-arts-umb': 'pathway-communications-umb',
}

export function resolveEquivalencyPathwayId(pathwayDocumentId: string | null): string | null {
  if (!pathwayDocumentId) return null
  return PATHWAY_EQ_ALIAS[pathwayDocumentId] ?? null
}

export interface DegreeAuditResult {
  pathwayDocumentId: string | null
  equivalencyPathwayId: string | null
  requiredCourseIds: string[]
  completedInPathway: string[]
  remainingCourseIds: string[]
  transferCreditRows: Array<{
    sourceCourseId: string
    completed: boolean
    classification: string
    destinationCourseCode: string
    destinationCreditsAwarded: number
  }>
  totalCreditsCompleted: number
  gradesSnapshot: Record<string, string>
  unofficialNotice: string
}

export function runDegreeAudit(input: {
  completedCourseIds: Set<string>
  grades: Record<string, string>
  pathwayDocumentId: string | null
  equivalencies: EquivalencyRecord[]
  courses: Course[]
}): DegreeAuditResult {
  const coursesById = Object.fromEntries(input.courses.map((c) => [c.id, c]))
  const eqPathway = resolveEquivalencyPathwayId(input.pathwayDocumentId)
  const required = eqPathway ? sourceCoursesForPathway(input.equivalencies, eqPathway) : []

  const completedInPathway = required.filter((id) => input.completedCourseIds.has(id))
  const remaining = required.filter((id) => !input.completedCourseIds.has(id))

  const transferCreditRows = eqPathway
    ? filterEquivalencies(input.equivalencies, { pathwayId: eqPathway }).map((rec) => ({
        sourceCourseId: rec.source_course_id,
        completed: input.completedCourseIds.has(rec.source_course_id),
        classification: rec.classification,
        destinationCourseCode: rec.destination_course_code,
        destinationCreditsAwarded: rec.destination_credits_awarded,
      }))
    : []

  let totalCreditsCompleted = 0
  for (const cid of input.completedCourseIds) {
    const c = coursesById[cid]
    if (c) totalCreditsCompleted += c.credits
  }

  const gradesSnapshot: Record<string, string> = {}
  for (const k of Object.keys(input.grades).sort()) {
    if (input.completedCourseIds.has(k)) gradesSnapshot[k] = input.grades[k]!
  }

  return {
    pathwayDocumentId: input.pathwayDocumentId,
    equivalencyPathwayId: eqPathway,
    requiredCourseIds: required,
    completedInPathway,
    remainingCourseIds: remaining,
    transferCreditRows,
    totalCreditsCompleted,
    gradesSnapshot,
    unofficialNotice: 'Unofficial audit only; not a degree evaluation from any institution.',
  }
}