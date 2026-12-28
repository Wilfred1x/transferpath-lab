import type { Course } from '../types/data'

export const AUDIT_SCOPE_PARTIAL = 'partial_transfer_pathway' as const
export const AUDIT_SCOPE_COMPLETE = 'complete_associate_degree' as const

export type AuditScope = typeof AUDIT_SCOPE_PARTIAL | typeof AUDIT_SCOPE_COMPLETE

export interface RequirementGroup {
  id: string
  kind: 'MANDATORY' | 'RECOMMENDED'
  choose_n?: number
  one_of?: string[]
  all_of?: string[]
}

export interface PathwayRequirementSpec {
  pathway_document_id?: string | null
  equivalency_pathway_id: string
  audit_scope: AuditScope
  requirement_groups: RequirementGroup[]
  catalog_candidate_course_ids?: string[]
  catalog_candidate_note?: string
  institutional_review_required?: boolean
}

export interface PathwayRequirementsFile {
  record_version: string
  pathways: Record<string, PathwayRequirementSpec>
}

function pickOneOf(
  group: RequirementGroup,
  completed: Set<string>,
  coursesById: Record<string, Course>,
): string | null {
  const options = group.one_of ?? []
  for (const cid of options) {
    if (completed.has(cid)) return cid
  }
  for (const cid of options) {
    if (coursesById[cid]) return cid
  }
  return options[0] ?? null
}

export function activeCoursesForPathway(
  spec: PathwayRequirementSpec,
  completed: Set<string>,
  coursesById: Record<string, Course>,
): string[] {
  const out: string[] = []
  for (const group of spec.requirement_groups ?? []) {
    if (group.kind === 'RECOMMENDED') continue
    if (group.one_of?.length) {
      const pick = pickOneOf(group, completed, coursesById)
      if (pick && !completed.has(pick)) out.push(pick)
      continue
    }
    for (const cid of group.all_of ?? []) {
      if (!completed.has(cid)) out.push(cid)
    }
  }
  return out
}

export function pathwayProgress(spec: PathwayRequirementSpec, completed: Set<string>) {
  const groups = (spec.requirement_groups ?? []).map((group) => {
    const mandatory = group.kind === 'MANDATORY'
    if (group.one_of?.length) {
      const satisfied = group.one_of.some((cid) => completed.has(cid))
      return { groupId: group.id, logic: 'ONE_OF' as const, satisfied, mandatory }
    }
    const needed = group.all_of ?? []
    const satisfied = needed.every((cid) => completed.has(cid))
    return { groupId: group.id, logic: 'ALL_OF' as const, satisfied, mandatory }
  })
  const mandatory = groups.filter((g) => g.mandatory)
  const mandatoryDone = mandatory.filter((g) => g.satisfied).length
  return {
    mandatoryGroupsTotal: mandatory.length,
    mandatoryGroupsSatisfied: mandatoryDone,
    pathwayMappedComplete: mandatory.length > 0 && mandatoryDone === mandatory.length,
    groups,
  }
}