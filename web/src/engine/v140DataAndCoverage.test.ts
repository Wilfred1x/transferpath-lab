import { describe, expect, it } from 'vitest'
import institutionsData from '../../public/data/institutions/institutions.json'
import pathwayRequirementsData from '../../public/data/degree_requirements/pathway_requirements.json'
import { APP_VERSION } from '../lib/appVersion'

type RawInst = {
  id: string
  tuition_fees?: {
    annual?: { tuition_usd?: number | null; tuition_plus_mandatory_fees_usd?: number | null }
    provenance?: { verification_status?: string; source_url?: string }
  } | null
  transfer_policy?: {
    provenance?: { source_url?: string; catalog_year?: string }
  } | null
}

describe('v1.4.0 data coverage and metadata', () => {
  it('sets APP_VERSION to 1.5.1', () => {
    expect(APP_VERSION).toBe('1.5.1')
  })

  it('has 12/12 verified tuition records and 12/12 transfer policies with official URLs', () => {
    const insts = institutionsData.institutions as RawInst[]
    expect(insts).toHaveLength(12)
    const verifiedTuition = insts.filter(
      (i) => i.tuition_fees?.provenance?.verification_status === 'verified',
    )
    const withPolicies = insts.filter(
      (i) => Boolean(i.transfer_policy?.provenance?.source_url?.startsWith('https://')),
    )
    expect(verifiedTuition).toHaveLength(12)
    expect(withPolicies).toHaveLength(12)
  })

  it('includes verified continuing Boston College tuition plus mandatory fees', () => {
    const insts = institutionsData.institutions as RawInst[]
    const bc = insts.find((i) => i.id === 'bc')
    expect(bc?.tuition_fees?.annual?.tuition_usd).toBe(75070)
    expect(bc?.tuition_fees?.annual?.tuition_plus_mandatory_fees_usd).toBe(76424)
  })

  it('includes structured partial specs for all 3 CS/CIT pathways (12/12 total)', () => {
    const pathways = (pathwayRequirementsData as { pathways: Record<string, { audit_scope?: string }> }).pathways
    expect(Object.keys(pathways)).toHaveLength(12)
    for (const key of [
      'pathway-cs-transfer-umass',
      'pathway-cs-concentration-umass',
      'pathway-cit-cs-transfer-umb',
    ]) {
      expect(pathways[key]?.audit_scope).toBe('partial_transfer_pathway')
    }
  })
})
