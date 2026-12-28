import { describe, expect, it } from 'vitest'
import institutionsDoc from '../../public/data/institutions/institutions.json'
import type { Institution } from '../types/data'
import { formatUsdOrUnknown, UNKNOWN_TUITION_LABEL } from '../lib/money'
import { projectTransferCosts, verifiedAnnualTuition } from './economicModel'

describe('economicModel tuition display', () => {
  const institutions = institutionsDoc.institutions as Institution[]

  it('uses full-time flat-band for UMass Amherst (15 cr/term × 4 semesters ≠ per-credit × 60)', () => {
    const umass = institutions.find((i) => i.id === 'umass-amherst')!
    const proj = projectTransferCosts(institutions, {
      communityCollegeId: 'bhcc',
      universityId: 'umass-amherst',
      ccTerms: 4,
      ccCreditsPerTerm: 12,
      universityYears: 2,
      universityCreditsPerSemester: 15,
    })
    expect(proj.uniPricingMethod).toBe('full_time_flat_band')
    expect(proj.uniCostUsd).toBe(38424)
    expect(proj.uniCostUsd).not.toBe(60 * 1256.5)
    const tuitionProv = umass.tuition_fees?.provenance as { verification_status?: string } | undefined
    expect(tuitionProv?.verification_status).toBe('verified')
  })

  it('uses part-time per-credit when university credits per term < 12', () => {
    const proj = projectTransferCosts(institutions, {
      communityCollegeId: 'bhcc',
      universityId: 'umass-amherst',
      ccTerms: 4,
      ccCreditsPerTerm: 12,
      universityYears: 2,
      universityCreditsPerSemester: 9,
      universityCreditsPerYear: 18,
    })
    expect(proj.uniPricingMethod).toBe('part_time_per_credit')
    expect(proj.uniPerCreditUsd).toBe(1256.5)
    expect(proj.uniCostUsd).toBe(18 * 2 * 1256.5)
  })

  it('uses full-time flat-band for UMass Dartmouth at 15 credits per term', () => {
    const uni = institutions.find((i) => i.id === 'umass-dartmouth')!
    const annual = verifiedAnnualTuition(uni)
    expect(annual?.amountUsd).toBeGreaterThan(0)
    const proj = projectTransferCosts(institutions, {
      communityCollegeId: 'bhcc',
      universityId: 'umass-dartmouth',
      ccTerms: 4,
      ccCreditsPerTerm: 12,
      universityYears: 2,
      universityCreditsPerSemester: 15,
    })
    expect(proj.uniPricingMethod).toBe('full_time_flat_band')
    expect(proj.uniCostUsd).toBe(4 * (annual!.amountUsd / 2))
  })

  it('withholds combined total unless both CC and university costs known', () => {
    const nullInstitutions = institutions.map((i) =>
      i.id === 'umass-lowell' ? { ...i, tuition_fees: undefined } : i,
    )
    const proj = projectTransferCosts(nullInstitutions, {
      communityCollegeId: 'bhcc',
      universityId: 'umass-lowell',
      ccTerms: 4,
      ccCreditsPerTerm: 12,
      universityYears: 2,
    })
    expect(proj.ccCostUsd).not.toBeNull()
    expect(proj.uniCostUsd).toBeNull()
    expect(proj.totalCostUsd).toBeNull()
  })

  it('formats unknown tuition label', () => {
    expect(formatUsdOrUnknown(null)).toBe(UNKNOWN_TUITION_LABEL)
  })

  it('warns when university tuition unavailable', () => {
    const nullInstitutions = institutions.map((i) =>
      i.id === 'umass-lowell' ? { ...i, tuition_fees: undefined } : i,
    )
    const proj = projectTransferCosts(nullInstitutions, {
      communityCollegeId: 'bhcc',
      universityId: 'umass-lowell',
      ccTerms: 4,
      ccCreditsPerTerm: 12,
      universityYears: 2,
    })
    expect(proj.uniTuitionWarning).toBeTruthy()
  })
})