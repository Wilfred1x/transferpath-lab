import type { Course, EquivalencyRecord } from '../types/data'
import { filterEquivalencies, sourceCoursesForPathway } from './equivalencies'
import {
  AUDIT_SCOPE_PARTIAL,
  activeCoursesForPathway,
  pathwayProgress,
  type PathwayRequirementsFile,
} from './requirementGroups'

export const PATHWAY_EQ_ALIAS: Record<string, string> = {
  'map-bhcc-economics-liberal-arts-umass-amherst': 'pathway-econ-umass',
  'map-bhcc-economics-liberal-arts-umb': 'pathway-econ-umb',
  'map-bhcc-economics-liberal-arts-umass-lowell': 'pathway-econ-uml',
  'map-bhcc-economics-liberal-arts-umass-dartmouth': 'pathway-econ-umassd',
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
  auditScope: typeof AUDIT_SCOPE_PARTIAL | 'complete_associate_degree'
  pathwayMappedComplete: boolean
  associateDegreeComplete: boolean
  auditScopeNotice: string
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

const PARTIAL_NOTICE =
  'Partial Transfer-Pathway Audit (mapped foundational courses only). ' +
  'This does not verify full 60-credit BHCC associate-degree general education, ' +
  'electives, or residency rules—confirm with the official BHCC catalog and advisors.'

export function runDegreeAudit(input: {
  completedCourseIds: Set<string>
  grades: Record<string, string>
  pathwayDocumentId: string | null
  equivalencies: EquivalencyRecord[]
  courses: Course[]
  pathwayRequirements?: PathwayRequirementsFile | null
}): DegreeAuditResult {
  const coursesById = Object.fromEntries(input.courses.map((c) => [c.id, c]))
  const eqPathway = resolveEquivalencyPathwayId(input.pathwayDocumentId)
  const spec = eqPathway ? input.pathwayRequirements?.pathways?.[eqPathway] : undefined

  let required: string[]
  let pathwayMappedComplete = false
  if (spec) {
    required = activeCoursesForPathway(spec, input.completedCourseIds, coursesById)
    pathwayMappedComplete = pathwayProgress(spec, input.completedCourseIds).pathwayMappedComplete
  } else if (eqPathway) {
    required = sourceCoursesForPathway(input.equivalencies, eqPathway)
  } else {
    required = []
  }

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
    auditScope: spec?.audit_scope ?? AUDIT_SCOPE_PARTIAL,
    pathwayMappedComplete,
    associateDegreeComplete: false,
    auditScopeNotice: PARTIAL_NOTICE,
    requiredCourseIds: required,
    completedInPathway,
    remainingCourseIds: remaining,
    transferCreditRows,
    totalCreditsCompleted,
    gradesSnapshot,
    unofficialNotice: 'Unofficial audit only; not a degree evaluation from any institution.',
  }
}