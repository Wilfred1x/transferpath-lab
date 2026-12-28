import type { Course, EquivalencyRecord, Institution, Pathway } from '../types/data'
import { passingCompletedSet, summarizeCredits } from './academicProgress'
import { filterEquivalencies, sourceCoursesForPathway } from './equivalencies'
import { destinationPathwayCompatible, suppressMassTransferEquivalencies } from './pathwayDestination'
import { summarizeMandatoryGroupProgress, type MandatoryGroupProgressView } from '../lib/pathwayProgress'
import {
  AUDIT_SCOPE_PARTIAL,
  activeCoursesForPathway,
  pathwayProgress,
  type PathwayRequirementsFile,
} from './requirementGroups'

export const PATHWAY_EQ_ALIAS: Record<string, string> = {
  'a2b-bhcc-cs-transfer-umass-amherst': 'pathway-cs-transfer-umass',
  'a2b-bhcc-cs-concentration-umass-amherst': 'pathway-cs-concentration-umass',
  'a2b-bhcc-cit-cs-transfer-umb': 'pathway-cit-cs-transfer-umb',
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
    destinationCreditsAwarded: number | null
    note?: string
  }>
  totalCreditsCompleted: number
  totalCreditsAttempted: number
  passingCompletedCourseIds: string[]
  destinationPathwayCompatibility: ReturnType<typeof destinationPathwayCompatible>
  equivalencySuppressed: boolean
  gradesSnapshot: Record<string, string>
  unofficialNotice: string
  /** Mandatory requirement-group progress (authoritative across workspaces). */
  mandatoryGroupProgress: MandatoryGroupProgressView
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
  destinationInstitutionId?: string | null
  destinationInstitution?: Institution | null
  pathways?: Pathway[]
  gradeAttemptsByCourse?: Record<string, string[]>
}): DegreeAuditResult {
  const coursesById = Object.fromEntries(input.courses.map((c) => [c.id, c]))
  const pathways = input.pathways ?? []
  const compatibility = destinationPathwayCompatible({
    destinationInstitutionId: input.destinationInstitutionId,
    pathwayDocumentId: input.pathwayDocumentId,
    pathways,
  })
  const suppressEquiv = suppressMassTransferEquivalencies({
    destinationInstitutionId: input.destinationInstitutionId,
    institution: input.destinationInstitution,
    compatibility,
  })

  const eqPathway =
    compatibility.compatible && input.pathwayDocumentId
      ? resolveEquivalencyPathwayId(input.pathwayDocumentId)
      : null
  const spec = eqPathway ? input.pathwayRequirements?.pathways?.[eqPathway] : undefined

  const passing = passingCompletedSet(input.completedCourseIds, input.grades, {
    attemptsByCourse: input.gradeAttemptsByCourse,
  })
  const creditSummary = summarizeCredits(
    input.completedCourseIds,
    coursesById,
    input.grades,
    input.gradeAttemptsByCourse,
  )

  let required: string[]
  let pathwayMappedComplete = false
  const evaluationAvailable = Boolean(spec) && compatibility.compatible && !suppressEquiv && Boolean(input.pathwayDocumentId)
  if (spec) {
    required = activeCoursesForPathway(spec, passing, coursesById)
    pathwayMappedComplete = pathwayProgress(spec, passing).pathwayMappedComplete
  } else if (eqPathway) {
    required = sourceCoursesForPathway(input.equivalencies, eqPathway)
  } else {
    required = []
  }

  const mandatoryGroupProgress = summarizeMandatoryGroupProgress({
    spec,
    completed: passing,
    evaluationAvailable,
  })

  const completedInPathway = required.filter((id) => passing.has(id))
  const remaining = required.filter((id) => !passing.has(id))

  let transferCreditRows: DegreeAuditResult['transferCreditRows'] = []
  if (eqPathway && !suppressEquiv) {
    transferCreditRows = filterEquivalencies(input.equivalencies, { pathwayId: eqPathway }).map((rec) => ({
      sourceCourseId: rec.source_course_id,
      completed: passing.has(rec.source_course_id),
      classification: rec.classification,
      destinationCourseCode: rec.destination_course_code,
      destinationCreditsAwarded: rec.destination_credits_awarded,
    }))
    if (spec?.institutional_review_required) {
      const existing = new Set(transferCreditRows.map((r) => r.sourceCourseId))
      for (const cid of spec.catalog_candidate_course_ids ?? []) {
        if (!existing.has(cid)) transferCreditRows.push({
          sourceCourseId: cid,
          completed: passing.has(cid),
          classification: 'institutional_review_required',
          destinationCourseCode: 'Not verified',
          destinationCreditsAwarded: null,
          note: 'Catalog candidate only; confirm destination applicability with an advisor.',
        })
      }
    }
  } else if (input.pathwayDocumentId && suppressEquiv) {
    transferCreditRows = []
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
    totalCreditsCompleted: creditSummary.creditsEarned,
    totalCreditsAttempted: creditSummary.creditsAttempted,
    passingCompletedCourseIds: [...passing],
    destinationPathwayCompatibility: compatibility,
    equivalencySuppressed: suppressEquiv,
    gradesSnapshot,
    unofficialNotice: 'Unofficial audit only; not a degree evaluation from any institution.',
    mandatoryGroupProgress,
  }
}