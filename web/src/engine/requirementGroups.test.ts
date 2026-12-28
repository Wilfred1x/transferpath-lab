import { describe, expect, it } from 'vitest'
import catalog from '../../public/data/course_catalogs/bhcc.json'
import reqsJson from '../../public/data/degree_requirements/pathway_requirements.json'
import type { PathwayRequirementsFile } from './requirementGroups'
import equivalencies from '../../public/data/equivalencies/mass_transfer.json'
import pathways from '../../public/data/degree_requirements/pathways.json'
import { runDegreeAudit } from './degreeAudit'
import { activeCoursesForPathway, pathwayProgress } from './requirementGroups'
import { scheduleCourses } from './scheduler'
import type { Course } from '../types/data'

describe('v1.0.1 requirement groups', () => {
  const reqs = reqsJson as PathwayRequirementsFile
  const courses = catalog.courses as Course[]
  const coursesById = Object.fromEntries(courses.map((c) => [c.id, c]))
  const econSpec = reqs.pathways['pathway-econ-umass']!

  it('lists UMass Amherst Economics as BA in pathways.json', () => {
    const pw = pathways.pathways.find((p) => p.id === 'map-bhcc-economics-liberal-arts-umass-amherst')!
    expect(pw.degree_type).toBe('BA')
    expect(pw.destination_program).toContain('(BA)')
  })

  it('schedules only one ONE_OF math course for economics', () => {
    const completed = new Set<string>()
    const active = activeCoursesForPathway(econSpec, completed, coursesById)
    const math = new Set(['bhcc:MAT231', 'bhcc:MAT281', 'bhcc:MAT181'])
    expect(active.filter((id) => math.has(id))).toHaveLength(1)
    // The selected math option now enforces MAT-194; match the Python fixture.
    const sched = scheduleCourses(courses, active, {
      completedCourseIds: ['bhcc:MAT194'], completedGrades: { 'bhcc:MAT194': 'C' },
    })
    expect(sched.feasible).toBe(true)
    const scheduledMath = sched.terms.flatMap((t) => t.courseIds).filter((id) => math.has(id))
    expect(scheduledMath).toHaveLength(1)
  })

  it('partial audit never marks associate degree complete', () => {
    const audit = runDegreeAudit({
      completedCourseIds: new Set(courses.map((c) => c.id)),
      grades: {},
      pathwayDocumentId: 'map-bhcc-economics-liberal-arts-umass-amherst',
      equivalencies: equivalencies.records,
      courses,
      pathwayRequirements: reqs,
    })
    expect(audit.associateDegreeComplete).toBe(false)
    expect(audit.auditScope).toBe('partial_transfer_pathway')
    expect(pathwayProgress(econSpec, new Set(['bhcc:ECO201', 'bhcc:ECO202', 'bhcc:MAT181'])).pathwayMappedComplete).toBe(
      true,
    )
  })
})