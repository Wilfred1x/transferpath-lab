import type { Institution } from '../types/data'

export function perCreditTotal(inst: Institution): number | null {
  const tf = inst.tuition_fees as Record<string, unknown> | undefined
  if (!tf) return null
  const per = tf.per_credit as Record<string, number | null> | undefined
  if (!per) return null
  if (per.total_usd != null) return per.total_usd
  if (per.tuition_usd != null && (per.mandatory_fees_usd != null || per.fees_usd != null)) {
    return per.tuition_usd + (per.mandatory_fees_usd ?? per.fees_usd ?? 0)
  }
  return null
}

export interface CostProjection {
  communityCollegeId: string
  universityId: string
  ccPerCreditUsd: number | null
  uniPerCreditUsd: number | null
  ccCredits: number
  uniCredits: number
  ccCostUsd: number | null
  uniCostUsd: number | null
  totalCostUsd: number | null
  disclaimer: string
  error?: string
}

export function projectTransferCosts(
  institutions: Institution[],
  params: {
    communityCollegeId: string
    universityId: string
    ccTerms: number
    ccCreditsPerTerm: number
    universityYears: number
    universityCreditsPerYear?: number
  },
): CostProjection {
  const byId = Object.fromEntries(institutions.map((i) => [i.id, i]))
  const cc = byId[params.communityCollegeId]
  const uni = byId[params.universityId]
  if (!cc || !uni) {
    return {
      communityCollegeId: params.communityCollegeId,
      universityId: params.universityId,
      ccPerCreditUsd: null,
      uniPerCreditUsd: null,
      ccCredits: 0,
      uniCredits: 0,
      ccCostUsd: null,
      uniCostUsd: null,
      totalCostUsd: null,
      disclaimer: '',
      error: 'Unknown institution id',
    }
  }

  const ccRate = perCreditTotal(cc)
  const uniRate = perCreditTotal(uni)
  const uniCreditsPerYear = params.universityCreditsPerYear ?? 30
  const ccCredits = params.ccTerms * params.ccCreditsPerTerm
  const uniCredits = params.universityYears * uniCreditsPerYear

  const ccCost = ccRate != null ? ccCredits * ccRate : null
  const uniCost = uniRate != null ? uniCredits * uniRate : null
  let totalCostUsd: number | null = null
  if (ccCost != null || uniCost != null) {
    totalCostUsd = (ccCost ?? 0) + (uniCost ?? 0)
  }

  return {
    communityCollegeId: params.communityCollegeId,
    universityId: params.universityId,
    ccPerCreditUsd: ccRate,
    uniPerCreditUsd: uniRate,
    ccCredits,
    uniCredits,
    ccCostUsd: ccCost,
    uniCostUsd: uniCost,
    totalCostUsd,
    disclaimer:
      'Illustrative model using published per-credit tuition where available; fees and aid vary.',
  }
}