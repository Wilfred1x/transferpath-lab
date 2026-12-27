import type { EquivalencyRecord } from '../types/data'

export function filterEquivalencies(
  records: EquivalencyRecord[],
  filters: {
    sourceInstitutionId?: string
    destinationInstitutionId?: string
    pathwayId?: string
    classification?: string
  },
): EquivalencyRecord[] {
  return records.filter((rec) => {
    if (filters.sourceInstitutionId && rec.source_institution_id !== filters.sourceInstitutionId) return false
    if (filters.destinationInstitutionId && rec.destination_institution_id !== filters.destinationInstitutionId) {
      return false
    }
    if (filters.pathwayId && rec.pathway_id !== filters.pathwayId) return false
    if (filters.classification && rec.classification !== filters.classification) return false
    return true
  })
}

export function sourceCoursesForPathway(records: EquivalencyRecord[], pathwayId: string): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const rec of filterEquivalencies(records, { pathwayId })) {
    if (rec.source_course_id && !seen.has(rec.source_course_id)) {
      seen.add(rec.source_course_id)
      out.push(rec.source_course_id)
    }
  }
  return out
}