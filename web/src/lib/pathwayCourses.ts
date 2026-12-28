import { resolveEquivalencyPathwayId } from '../engine/degreeAudit'
import type { PathwayRequirementsFile } from '../engine/requirementGroups'
import type { EquivalencyRecord } from '../types/data'
import { filterEquivalencies } from '../engine/equivalencies'

export function courseIdsForPathwaySpec(spec: PathwayRequirementsFile['pathways'][string]): string[] {
  const ids = new Set<string>(spec.catalog_candidate_course_ids ?? [])
  for (const g of spec.requirement_groups ?? []) {
    for (const cid of g.one_of ?? g.all_of ?? []) ids.add(cid)
  }
  return [...ids]
}

export function pathwaySeedCourseIds(
  pathwayDocumentId: string | null,
  pathwayRequirements: PathwayRequirementsFile,
  equivalencies: EquivalencyRecord[],
): string[] {
  const eqId = resolveEquivalencyPathwayId(pathwayDocumentId)
  if (eqId && pathwayRequirements.pathways[eqId]) {
    return courseIdsForPathwaySpec(pathwayRequirements.pathways[eqId])
  }
  if (eqId) {
    return filterEquivalencies(equivalencies, { pathwayId: eqId })
      .filter((r) => r.classification === 'verified_direct')
      .map((r) => r.source_course_id)
      .filter((id, i, arr) => arr.indexOf(id) === i)
  }
  return []
}