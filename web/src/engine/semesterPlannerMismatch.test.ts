import { describe, expect, it } from 'vitest'
import institutionsDoc from '../../public/data/institutions/institutions.json'
import equivalencies from '../../public/data/equivalencies/mass_transfer.json'
import catalog from '../../public/data/course_catalogs/bhcc.json'
import pathwayRequirements from '../../public/data/degree_requirements/pathway_requirements.json'
import pathwaysDoc from '../../public/data/degree_requirements/pathways.json'
import type { Course, EquivalencyRecord, Institution } from '../types/data'
import { runDegreeAudit } from './degreeAudit'

describe('semester planner destination mismatch guard', () => {
  const courses = catalog.courses as Course[]
  const eqRecords = equivalencies.records as EquivalencyRecord[]
  const institutions = institutionsDoc.institutions as Institution[]
  const pathways = pathwaysDoc.pathways
  const mit = institutions.find((i) => i.id === 'mit')!

  it('flags MIT destination with UMass economics pathway as suppressed', () => {
    const audit = runDegreeAudit({
      completedCourseIds: new Set(['bhcc:ECO201']),
      grades: { 'bhcc:ECO201': 'B' },
      pathwayDocumentId: 'map-bhcc-economics-liberal-arts-umass-amherst',
      destinationInstitutionId: 'mit',
      destinationInstitution: mit,
      equivalencies: eqRecords,
      courses,
      pathwayRequirements: pathwayRequirements as never,
      pathways,
    })
    expect(audit.destinationPathwayCompatibility.compatible).toBe(false)
    expect(audit.equivalencySuppressed).toBe(true)
    expect(audit.destinationPathwayCompatibility.reason).toBe('destination_pathway_mismatch')
  })
})