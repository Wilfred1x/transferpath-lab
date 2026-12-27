import { describe, expect, it } from 'vitest'
import institutionsDoc from '../../public/data/institutions/institutions.json'
import type { Institution } from '../types/data'
import { formatUsdOrUnknown, UNKNOWN_TUITION_LABEL } from '../lib/money'
import { projectTransferCosts, verifiedAnnualTuition } from './economicModel'

describe('economicModel tuition display', () => {
  const institutions = institutionsDoc.institutions as Institution[]

  it('computes combined BHCC + UMass Amherst cost with verified per-credit tuition', () => {
    const umass = institutions.find((i) => i.id === 'umass-amherst')!
    const proj = projectTransferCosts(institutions, {
      communityCollegeId: 'bhcc',
      universityId: 'umass-amherst',
      ccTerms: 4,
      ccCreditsPerTerm: 12,
      universityYears: 2,
    })
    expect(proj.uniPerCreditUsd).toBe(1256.5)
    expect(proj.totalCostUsd).not.toBeNull()
    expect(proj.totalCostUsd).toBeGreaterThan(0)
    const tuitionProv = umass.tuition_fees?.provenance as { verification_status?: string } | undefined
    expect(tuitionProv?.verification_status).toBe('verified')
  })

  it('uses verified annual tuition for UMass Dartmouth', () => {
    const uni = institutions.find((i) => i.id === 'umass-dartmouth')!
    const annual = verifiedAnnualTuition(uni)
    expect(annual?.amountUsd).toBeGreaterThan(0)
    const proj = projectTransferCosts(institutions, {
      communityCollegeId: 'bhcc',
      universityId: 'umass-dartmouth',
      ccTerms: 4,
      ccCreditsPerTerm: 12,
      universityYears: 2,
    })
    expect(proj.uniPricingMethod).toBe('annual')
    expect(proj.uniCostUsd).toBe(2 * (annual!.amountUsd))
  })

  it('withholds combined total unless both CC and university costs known', () => {
    const proj = projectTransferCosts(institutions, {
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
    const proj = projectTransferCosts(institutions, {
      communityCollegeId: 'bhcc',
      universityId: 'umass-lowell',
      ccTerms: 4,
      ccCreditsPerTerm: 12,
      universityYears: 2,
    })
    expect(proj.uniTuitionWarning).toBeTruthy()
  })
})