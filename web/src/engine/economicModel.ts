import type { Institution } from '../types/data'

export function perCreditTotal(inst: Institution): number | null {
  const tf = inst.tuition_fees as Record<string, unknown> | undefined
  if (!tf) return null
  const per = tf.per_credit as Record<string, number | null> | undefined
  if (!per) return null
  if (per.total_usd != null) return per.total_usd
  if (per.total_tuition_fees_usd != null) return per.total_tuition_fees_usd
  if (per.tuition_usd != null && (per.mandatory_fees_usd != null || per.fees_usd != null)) {
    return per.tuition_usd + (per.mandatory_fees_usd ?? per.fees_usd ?? 0)
  }
  if (per.tuition_usd != null) return per.tuition_usd
  return null
}

export interface VerifiedAnnualTuition {
  amountUsd: number
  label: string
  includesFees: boolean
}

export function verifiedAnnualTuition(inst: Institution): VerifiedAnnualTuition | null {
  const tf = inst.tuition_fees as Record<string, unknown> | undefined
  if (!tf) return null
  const annual = tf.annual as Record<string, number | null> | undefined
  if (!annual) return null
  const ay = (tf.ay_label as string) || 'Published academic year'
  if (annual.tuition_plus_mandatory_fees_usd != null) {
    return {
      amountUsd: annual.tuition_plus_mandatory_fees_usd,
      label: ay,
      includesFees: true,
    }
  }
  if (annual.tuition_usd != null) {
    return {
      amountUsd: annual.tuition_usd,
      label: ay,
      includesFees: false,
    }
  }
  return null
}

export function tuitionDataQuality(inst: Institution): 'verified' | 'partial' | 'unavailable' {
  const tf = inst.tuition_fees as Record<string, unknown> | undefined
  if (!tf) return 'unavailable'
  if ((tf.verification_status as string) === 'partial') return 'partial'
  if (perCreditTotal(inst) != null || verifiedAnnualTuition(inst) != null) return 'verified'
  return 'unavailable'
}

export interface CostProjection {
  communityCollegeId: string
  universityId: string
  ccPerCreditUsd: number | null
  uniPerCreditUsd: number | null
  uniAnnualTuition: VerifiedAnnualTuition | null
  uniPricingMethod: 'per_credit' | 'annual' | 'none'
  ccTuitionLabel: string | null
  uniTuitionLabel: string | null
  ccCredits: number
  uniCredits: number
  ccCostUsd: number | null
  uniCostUsd: number | null
  totalCostUsd: number | null
  uniTuitionWarning: string | null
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
      uniAnnualTuition: null,
      uniPricingMethod: 'none',
      ccTuitionLabel: null,
      uniTuitionLabel: null,
      ccCredits: 0,
      uniCredits: 0,
      ccCostUsd: null,
      uniCostUsd: null,
      totalCostUsd: null,
      uniTuitionWarning: null,
      disclaimer: '',
      error: 'Unknown institution id',
    }
  }

  const ccRate = perCreditTotal(cc)
  const uniRate = perCreditTotal(uni)
  const uniAnnual = verifiedAnnualTuition(uni)
  const ccTf = cc.tuition_fees as Record<string, unknown> | undefined
  const ccTuitionLabel = (ccTf?.ay_label as string) ?? null

  const uniCreditsPerYear = params.universityCreditsPerYear ?? 30
  const ccCredits = params.ccTerms * params.ccCreditsPerTerm
  const uniCredits = params.universityYears * uniCreditsPerYear

  const ccCost = ccRate != null ? ccCredits * ccRate : null

  let uniCost: number | null = null
  let uniPricingMethod: CostProjection['uniPricingMethod'] = 'none'
  let uniTuitionLabel: string | null = null
  let uniTuitionWarning: string | null = null

  const uniQuality = tuitionDataQuality(uni)

  if (uniRate != null) {
    uniPricingMethod = 'per_credit'
    uniCost = uniCredits * uniRate
    uniTuitionLabel = `Per-credit (${((uni.tuition_fees as Record<string, unknown>)?.ay_label as string) ?? 'published rate'})`
  } else if (uniAnnual) {
    uniPricingMethod = 'annual'
    uniCost = params.universityYears * uniAnnual.amountUsd
    uniTuitionLabel = `${uniAnnual.label}${uniAnnual.includesFees ? ' (tuition + mandatory fees)' : ' (tuition)'}`
  } else if (uniQuality === 'partial') {
    uniTuitionWarning =
      'University tuition in this dataset is marked partial — official tables may require JavaScript or institutional review. No university total is included below.'
  } else {
    uniTuitionWarning =
      'No verified per-credit or annual tuition row for this university in institutions.json. University cost is omitted from the total (not estimated).'
  }

  let totalCostUsd: number | null = null
  if (ccCost != null || uniCost != null) {
    totalCostUsd = (ccCost ?? 0) + (uniCost ?? 0)
  }

  return {
    communityCollegeId: params.communityCollegeId,
    universityId: params.universityId,
    ccPerCreditUsd: ccRate,
    uniPerCreditUsd: uniRate,
    uniAnnualTuition: uniAnnual,
    uniPricingMethod,
    ccTuitionLabel,
    uniTuitionLabel,
    ccCredits,
    uniCredits,
    ccCostUsd: ccCost,
    uniCostUsd: uniCost,
    totalCostUsd,
    uniTuitionWarning,
    disclaimer:
      'Illustrative model using only verified published tuition fields from institutions.json; fees, housing, and aid vary.',
  }
}