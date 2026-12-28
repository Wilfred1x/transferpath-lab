import { describe, expect, it } from 'vitest'
import institutionsDoc from '../../public/data/institutions/institutions.json'
import equivalencies from '../../public/data/equivalencies/mass_transfer.json'
import catalog from '../../public/data/course_catalogs/bhcc.json'
import benchmarkRows from '../../public/data/research/benchmark_results.json'
import type { Course, EquivalencyRecord, Institution } from '../types/data'
import {
  gradePasses,
  passingCompletedSet,
  summarizeCredits,
} from './academicProgress'
import { runDegreeAudit } from './degreeAudit'
import { projectTransferCosts } from './economicModel'
import { runScenarioSensitivity } from './scenarioSensitivity'
import { rowsForComparativeChart, type BenchmarkRow } from './benchmarkDiagnostics'
import { scheduleCourses } from './scheduler'
import { formatUsdOrUnknown, UNKNOWN_TUITION_LABEL } from '../lib/money'
import pathwayRequirements from '../../public/data/degree_requirements/pathway_requirements.json'
import pathwaysDoc from '../../public/data/degree_requirements/pathways.json'

const institutions = institutionsDoc.institutions as Institution[]
const courses = catalog.courses as Course[]
const eqRecords = equivalencies.records as EquivalencyRecord[]
const pathways = pathwaysDoc.pathways

describe('v1.1.3 regression (vitest)', () => {
  const coursesById = Object.fromEntries(courses.map((c) => [c.id, c]))

  it('F grade cannot satisfy a degree requirement or earn credits', () => {
    const audit = runDegreeAudit({
      completedCourseIds: new Set(['bhcc:ECO201', 'bhcc:ECO202']),
      grades: { 'bhcc:ECO201': 'F', 'bhcc:ECO202': 'B' },
      pathwayDocumentId: 'map-bhcc-economics-liberal-arts-umass-amherst',
      destinationInstitutionId: 'umass-amherst',
      equivalencies: eqRecords,
      courses,
      pathwayRequirements: pathwayRequirements as never,
      pathways,
    })
    expect(audit.passingCompletedCourseIds).not.toContain('bhcc:ECO201')
    expect(audit.completedInPathway).not.toContain('bhcc:ECO201')
    expect(
      summarizeCredits(new Set(['bhcc:ECO201']), coursesById, { 'bhcc:ECO201': 'F' }).creditsEarned,
    ).toBe(0)
    expect(gradePasses('F')).toBe(false)
  })

  it('W grade cannot generate earned credits or satisfy requirements', () => {
    expect(gradePasses('W')).toBe(false)
    const passing = passingCompletedSet(new Set(['bhcc:ECO201']), { 'bhcc:ECO201': 'W' })
    expect(passing.has('bhcc:ECO201')).toBe(false)
  })

  it('repeated courses cannot generate duplicate earned credits', () => {
    const attempts = { 'bhcc:MAT197': ['F', 'B'] }
    const summary = summarizeCredits(new Set(['bhcc:MAT197']), coursesById, {}, attempts)
    expect(summary.creditsEarned).toBe(coursesById['bhcc:MAT197']!.credits)
  })

  it('mismatched MIT + UMass pathway cannot generate false direct equivalencies', () => {
    const mit = institutions.find((i) => i.id === 'mit')!
    const audit = runDegreeAudit({
      completedCourseIds: new Set(['bhcc:ECO201']),
      grades: { 'bhcc:ECO201': 'A' },
      pathwayDocumentId: 'map-bhcc-economics-liberal-arts-umass-amherst',
      destinationInstitutionId: 'mit',
      destinationInstitution: mit,
      equivalencies: eqRecords,
      courses,
      pathwayRequirements: pathwayRequirements as never,
      pathways,
    })
    expect(audit.equivalencySuppressed).toBe(true)
    expect(
      audit.transferCreditRows.filter(
        (r) => r.classification === 'verified_direct' && r.sourceCourseId !== '__policy__',
      ),
    ).toHaveLength(0)
  })

  it('unknown university tuition cannot become $0 in scenario lab', () => {
    const points = runScenarioSensitivity(institutions, {
      ccTerms: 4,
      ccCreditsPerTerm: 12,
      universityYears: 2,
      universityId: 'umass-lowell',
      tuitionMultiplierCc: 1,
      tuitionMultiplierUni: 1,
      includeSummer: false,
      summerExtraTerms: 0,
      opportunityCostPerTermUsd: 0,
    })
    for (const p of points) {
      expect(p.uniCostUsd).not.toBe(0)
      if (p.uniCostUsd == null) {
        expect(formatUsdOrUnknown(p.uniCostUsd)).toBe(UNKNOWN_TUITION_LABEL)
      }
    }
  })

  it('four full-time UMass Amherst semesters equal $38,424', () => {
    const proj = projectTransferCosts(institutions, {
      communityCollegeId: 'bhcc',
      universityId: 'umass-amherst',
      ccTerms: 4,
      ccCreditsPerTerm: 12,
      universityYears: 2,
      universityCreditsPerSemester: 15,
    })
    expect(proj.uniCostUsd).toBe(38424)
  })

  it('economic comparisons disclose unequal educational outcomes', () => {
    const points = runScenarioSensitivity(institutions, {
      ccTerms: 4,
      ccCreditsPerTerm: 12,
      universityYears: 2,
      universityId: 'umass-amherst',
      tuitionMultiplierCc: 1,
      tuitionMultiplierUni: 1,
      includeSummer: false,
      summerExtraTerms: 0,
      opportunityCostPerTermUsd: 0,
    })
    expect(points.some((p) => !p.equivalentEducationalOutcome)).toBe(true)
  })

  it('unknown prerequisites prevent unconditional feasibility (conditional_on_available_data)', () => {
    const fixture = [
      ...courses,
      {
        ...courses[0]!,
        id: 'bhcc:TEST998',
        code: 'TEST 998',
        prerequisite_status: 'unverified_missing' as const,
      },
    ]
    const sched = scheduleCourses(fixture, ['bhcc:TEST998'])
    expect(sched.feasibilityQualification).toBe('conditional_on_available_data')
  })

  it('infeasible benchmark scenarios excluded from valid comparative charts', () => {
    const chart = rowsForComparativeChart(benchmarkRows.rows as BenchmarkRow[])
    expect(chart.some((r) => r.scenario_id === 'syn-infeasible-plan')).toBe(false)
  })

  it('alternative pathway evaluations account for passing completed coursework', () => {
    const audit = runDegreeAudit({
      completedCourseIds: new Set(['bhcc:ECO201']),
      grades: { 'bhcc:ECO201': 'F' },
      pathwayDocumentId: 'map-bhcc-economics-liberal-arts-umass-amherst',
      destinationInstitutionId: 'umass-amherst',
      equivalencies: eqRecords,
      courses,
      pathwayRequirements: pathwayRequirements as never,
      pathways,
    })
    expect(audit.remainingCourseIds).toContain('bhcc:ECO201')
  })

  it('developmental courses do not advance degree-credit totals', () => {
    const summary = summarizeCredits(new Set(['bhcc:MAT097']), coursesById, { 'bhcc:MAT097': 'A' })
    expect(summary.creditsAttempted).toBe(3)
    expect(summary.creditsEarned).toBe(0)
  })

  it('engines produce consistent earned-credit summary on equivalent inputs', () => {
    const ids = new Set(['bhcc:ECO201', 'bhcc:MAT097'])
    const grades = { 'bhcc:ECO201': 'B', 'bhcc:MAT097': 'A' }
    const summary = summarizeCredits(ids, coursesById, grades)
    expect(summary.creditsEarned).toBe(coursesById['bhcc:ECO201']!.credits)
  })

  it('empty profiles and unsupported destinations fail safely', () => {
    const audit = runDegreeAudit({
      completedCourseIds: new Set(),
      grades: {},
      pathwayDocumentId: null,
      destinationInstitutionId: 'mit',
      equivalencies: eqRecords,
      courses,
      pathways,
    })
    expect(audit.totalCreditsCompleted).toBe(0)
    expect(audit.requiredCourseIds).toHaveLength(0)
  })
})