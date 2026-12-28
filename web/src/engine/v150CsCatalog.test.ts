import { describe, expect, it } from 'vitest'
import rawCatalog from '../../public/data/course_catalogs/bhcc.json'
import rawReqs from '../../public/data/degree_requirements/pathway_requirements.json'
import rawPathways from '../../public/data/degree_requirements/pathways.json'
import { scheduleCourses } from './scheduler'
import { optimizeSchedule } from './optimizer'
import { validateSemesterPlan } from './planValidation'
import { runDegreeAudit } from './degreeAudit'
import { pathwaySeedCourseIds } from '../lib/pathwayCourses'
import type { PathwayRequirementsFile } from './requirementGroups'
import type { Course, Pathway } from '../types/data'

const courses = rawCatalog.courses as Course[]
const requirements = rawReqs as PathwayRequirementsFile
const pathways = rawPathways.pathways as Pathway[]
describe('v1.5.0 CS/CIT catalog', () => {
  it('retains 344 rows and refuses to schedule unknown credits', () => {
    expect(courses).toHaveLength(344)
    const id = 'bhcc:CSC299'
    const row = courses.find((c) => c.id === id)
    expect(row?.credits).toBeNull()
    expect(row?.prerequisite_status).toBe('unverified_missing')
    expect(scheduleCourses(courses, [id]).feasible).toBe(false)
    expect(optimizeSchedule(courses, [id]).feasible).toBe(false)
    expect(validateSemesterPlan(courses, new Set(), [[id]], 15).valid).toBe(false)
  })

  it('links candidate courses without claiming transfer equivalencies or making candidates mandatory', () => {
    const pathwayId = 'a2b-bhcc-cs-transfer-umass-amherst'
    expect(pathwaySeedCourseIds(pathwayId, requirements, [])).toContain('bhcc:CSC120')
    const audit = runDegreeAudit({
      completedCourseIds: new Set(),
      grades: {},
      pathwayDocumentId: pathwayId,
      equivalencies: [],
      courses,
      pathways,
      destinationInstitutionId: 'umass-amherst',
      pathwayRequirements: requirements,
    })
    expect(audit.transferCreditRows).toHaveLength(11)
    expect(audit.transferCreditRows.every((r) => r.classification === 'institutional_review_required' && r.destinationCreditsAwarded === null)).toBe(true)
    expect(audit.requiredCourseIds).not.toContain('bhcc:CSC120')
  })
})
