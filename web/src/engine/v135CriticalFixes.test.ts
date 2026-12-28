import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { scheduleCourses } from './scheduler'
import { validateSemesterPlan } from './planValidation'
import { passingCompletedSet } from './academicProgress'
import { runDegreeAudit } from './degreeAudit'
import type { Course, EquivalencyRecord, Institution, Pathway } from '../types/data'
import type { PathwayRequirementsFile } from './requirementGroups'

const ROOT = resolve(__dirname, '../../..')
const bhccCatalog = JSON.parse(readFileSync(resolve(ROOT, 'data/course_catalogs/bhcc.json'), 'utf8'))
const courses: Course[] = bhccCatalog.courses
const institutions: Institution[] = JSON.parse(
  readFileSync(resolve(ROOT, 'data/institutions/institutions.json'), 'utf8'),
).institutions
const equivalencies: EquivalencyRecord[] = JSON.parse(
  readFileSync(resolve(ROOT, 'data/equivalencies/mass_transfer.json'), 'utf8'),
).records
const pathways: Pathway[] = JSON.parse(
  readFileSync(resolve(ROOT, 'data/degree_requirements/pathways.json'), 'utf8'),
).pathways
const pathwayRequirements: PathwayRequirementsFile = JSON.parse(
  readFileSync(resolve(ROOT, 'data/degree_requirements/pathway_requirements.json'), 'utf8'),
)

describe('v1.3.5 critical bug-fix regressions', () => {
  it('Math pathway with max 4 credits/term puts 1 course per term and MAT-282 strictly before MAT-283', () => {
    const mathIds = ['bhcc:MAT282', 'bhcc:MAT283', 'bhcc:MAT285', 'bhcc:MAT291']
    const result = scheduleCourses(courses, mathIds, {
      maxCreditsPerTerm: 4,
      completedCourseIds: ['bhcc:MAT197', 'bhcc:MAT281'],
      completedGrades: { 'bhcc:MAT197': 'A', 'bhcc:MAT281': 'A' },
    })
    expect(result.feasible).toBe(true)
    expect(result.terms.length).toBeGreaterThanOrEqual(4)
    for (const term of result.terms) {
      expect(term.credits).toBeLessThanOrEqual(4)
    }
    const idxOf = (id: string) => result.terms.findIndex((t) => t.courseIds.includes(id))
    expect(idxOf('bhcc:MAT282')).toBeGreaterThanOrEqual(0)
    expect(idxOf('bhcc:MAT283')).toBeGreaterThan(idxOf('bhcc:MAT282'))
    expect(idxOf('bhcc:MAT285')).toBeGreaterThan(idxOf('bhcc:MAT282'))

    const check = validateSemesterPlan(
      courses,
      new Set(['bhcc:MAT197', 'bhcc:MAT281']),
      result.terms.map((t) => t.courseIds),
      4,
    )
    expect(check.valid).toBe(true)
  })

  it('Biology pathway with max 15 credits/term never exceeds 15 credits in any term', () => {
    const audit = runDegreeAudit({
      completedCourseIds: new Set(),
      grades: {},
      pathwayDocumentId: 'map-bhcc-biology-liberal-arts-umb',
      equivalencies,
      courses,
      pathwayRequirements,
      destinationInstitutionId: 'umb',
      destinationInstitution: institutions.find((i) => i.id === 'umb') ?? null,
      pathways,
    })
    const result = scheduleCourses(courses, audit.remainingCourseIds, {
      maxCreditsPerTerm: 15,
      completedCourseIds: [],
      completedGrades: {},
    })
    for (const term of result.terms) {
      expect(term.credits).toBeLessThanOrEqual(15)
    }
  })

  it('Failed MAT-197 (F), W, I, INC, and IP do not satisfy requirements; repeat F -> C+ does', () => {
    for (const bad of ['F', 'W', 'I', 'INC', 'IP']) {
      const passing = passingCompletedSet(new Set(['bhcc:MAT197']), { 'bhcc:MAT197': bad })
      expect(passing.has('bhcc:MAT197')).toBe(false)
    }
    const repeated = passingCompletedSet(
      new Set(['bhcc:MAT197']),
      { 'bhcc:MAT197': 'C+' },
      { attemptsByCourse: { 'bhcc:MAT197': ['F', 'C+'] } },
    )
    expect(repeated.has('bhcc:MAT197')).toBe(true)
  })

  it('MIT destination with UMass Boston Biology pathway suppresses audit and marks progress unavailable', () => {
    const mit = institutions.find((i) => i.id === 'mit') ?? null
    const audit = runDegreeAudit({
      completedCourseIds: new Set(),
      grades: {},
      pathwayDocumentId: 'map-bhcc-biology-liberal-arts-umb',
      equivalencies,
      courses,
      pathwayRequirements,
      destinationInstitutionId: 'mit',
      destinationInstitution: mit,
      pathways,
    })
    expect(audit.destinationPathwayCompatibility.compatible).toBe(false)
    expect(audit.equivalencySuppressed).toBe(true)
    expect(audit.mandatoryGroupProgress.status).toBe('unavailable')
    expect(audit.transferCreditRows.length).toBe(0)
  })
})
