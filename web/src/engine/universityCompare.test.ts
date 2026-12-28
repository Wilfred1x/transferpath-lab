import { describe, expect, it } from 'vitest'
import institutionsDoc from '../../public/data/institutions/institutions.json'
import type { Institution } from '../types/data'
import { compareUniversities, DEFAULT_COMPARE_WEIGHTS } from './universityCompare'
import { perCreditTotal } from './economicModel'

describe('universityCompare tuition integrity', () => {
  const institutions = institutionsDoc.institutions as Institution[]

  it('does not treat null tuition as zero in score', () => {
    const nullInstitutions = institutions.map((i) =>
      i.id === 'umass-lowell' ? { ...i, tuition_fees: undefined } : i,
    )
    const lowell = nullInstitutions.find((i) => i.id === 'umass-lowell')!
    expect(perCreditTotal(lowell)).toBeNull()
    const rows = compareUniversities(nullInstitutions, ['bhcc', 'umass-lowell', 'umass-amherst'], DEFAULT_COMPARE_WEIGHTS)
    const lowellRow = rows.find((r) => r.institution.id === 'umass-lowell')!
    expect(lowellRow.tuitionExcludedFromScore).toBe(true)
    expect(lowellRow.breakdown[0]!.weighted).toBe(0)
  })
})