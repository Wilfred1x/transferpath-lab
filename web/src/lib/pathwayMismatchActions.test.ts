import { describe, expect, it } from 'vitest'
import { applyClearIncompatiblePathway, applySwitchDestinationToPathway } from './pathwayMismatchActions'
import type { AcademicProfile } from '../types/data'

const base: AcademicProfile = {
  id: 'p1',
  label: 'Test',
  synthetic: false,
  name: 'T',
  completedCourseIds: [],
  grades: {},
  pathwayId: 'map-bhcc-economics-liberal-arts-umass-amherst',
  destinationInstitutionId: 'mit',
  notes: '',
}

describe('pathwayMismatchActions', () => {
  it('switches destination to pathway institution', () => {
    const next = applySwitchDestinationToPathway(base, 'umass-amherst')
    expect(next.destinationInstitutionId).toBe('umass-amherst')
    expect(next.pathwayId).toBe(base.pathwayId)
  })

  it('clears incompatible pathway', () => {
    const next = applyClearIncompatiblePathway(base)
    expect(next.pathwayId).toBeNull()
    expect(next.destinationInstitutionId).toBe('mit')
  })
})