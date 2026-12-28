import type { Institution } from '../types/data'

export const FULL_TIME_CREDITS_PER_TERM = 12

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

export function fullTimeSemesterUsd(inst: Institution): number | null {
  const tf = inst.tuition_fees as Record<string, unknown> | undefined
  if (!tf) return null
  const annual = tf.annual as Record<string, number | null> | undefined
  if (!annual) return null
  if (annual.full_time_semester_usd != null) return annual.full_time_semester_usd
  if (annual.tuition_plus_mandatory_fees_usd != null) {
    return annual.tuition_plus_mandatory_fees_usd / 2
  }
  if (annual.tuition_usd != null) return annual.tuition_usd / 2
  return null
}

export function tuitionDataQuality(inst: Institution): 'verified' | 'partial' | 'unavailable' {
  const tf = inst.tuition_fees as Record<string, unknown> | undefined
  if (!tf) return 'unavailable'
  const provenance = tf.provenance as { verification_status?: string } | undefined
  if (provenance?.verification_status === 'partial' || tf.verification_status === 'partial') return 'partial'
  if (perCreditTotal(inst) != null || verifiedAnnualTuition(inst) != null) return 'verified'
  return 'unavailable'
}

export type UniPricingMethod =
  | 'full_time_flat_band'
  | 'part_time_per_credit'
  | 'annual'
  | 'none'

export interface CostProjection {
  communityCollegeId: string
  universityId: string
  ccPerCreditUsd: number | null
  uniPerCreditUsd: number | null
  uniFullTimeSemesterUsd: number | null
  uniPartTimeFixedFeesPerSemesterUsd: number | null
  uniAnnualTuition: VerifiedAnnualTuition | null
  uniPricingMethod: UniPricingMethod
  uniBillingMethodLabel: string | null
  ccTuitionLabel: string | null
  uniTuitionLabel: string | null
  ccCredits: number
  uniCredits: number
  universitySemesters: number
  universityCreditsPerSemester: number
  ccCostUsd: number | null
  uniCostUsd: number | null
  totalCostUsd: number | null
  costEstimateComplete: boolean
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
    universityCreditsPerSemester?: number
  },
): CostProjection {
  if (
    params.ccTerms < 0 ||
    params.ccCreditsPerTerm < 0 ||
    params.universityYears < 0 ||
    (params.universityCreditsPerYear != null && params.universityCreditsPerYear < 0) ||
    (params.universityCreditsPerSemester != null && params.universityCreditsPerSemester < 0)
  ) {
    return {
      communityCollegeId: params.communityCollegeId,
      universityId: params.universityId,
      ccPerCreditUsd: null,
      uniPerCreditUsd: null,
      uniFullTimeSemesterUsd: null,
      uniPartTimeFixedFeesPerSemesterUsd: null,
      uniAnnualTuition: null,
      uniPricingMethod: 'none',
      uniBillingMethodLabel: null,
      ccTuitionLabel: null,
      uniTuitionLabel: null,
      ccCredits: 0,
      uniCredits: 0,
      universitySemesters: 0,
      universityCreditsPerSemester: 0,
      ccCostUsd: null,
      uniCostUsd: null,
      totalCostUsd: null,
      costEstimateComplete: false,
      uniTuitionWarning: null,
      disclaimer: '',
      error: 'Inputs cannot be negative. Enter zero or positive values.',
    }
  }

  const byId = Object.fromEntries(institutions.map((i) => [i.id, i]))
  const cc = byId[params.communityCollegeId]
  const uni = byId[params.universityId]
  if (!cc || !uni) {
    return {
      communityCollegeId: params.communityCollegeId,
      universityId: params.universityId,
      ccPerCreditUsd: null,
      uniPerCreditUsd: null,
      uniFullTimeSemesterUsd: null,
      uniPartTimeFixedFeesPerSemesterUsd: null,
      uniAnnualTuition: null,
      uniPricingMethod: 'none',
      uniBillingMethodLabel: null,
      ccTuitionLabel: null,
      uniTuitionLabel: null,
      ccCredits: 0,
      uniCredits: 0,
      universitySemesters: 0,
      universityCreditsPerSemester: 0,
      ccCostUsd: null,
      uniCostUsd: null,
      totalCostUsd: null,
      costEstimateComplete: false,
      uniTuitionWarning: null,
      disclaimer: '',
      error: 'Unknown institution id',
    }
  }

  const ccRate = perCreditTotal(cc)
  const uniRate = perCreditTotal(uni)
  const uniAnnual = verifiedAnnualTuition(uni)
  const semesterFt = fullTimeSemesterUsd(uni)
  const uniTf = uni.tuition_fees as Record<string, unknown> | undefined
  const fixedPartTimeFees = (uniTf?.part_time_fixed_mandatory_fees_per_semester_usd as number | undefined) ?? null
  const ccTf = cc.tuition_fees as Record<string, unknown> | undefined
  const ccTuitionLabel = (ccTf?.ay_label as string) ?? null

  const uniCreditsPerYear = params.universityCreditsPerYear ?? 30
  const universitySemesters = params.universityYears * 2
  const creditsPerSemester =
    params.universityCreditsPerSemester ?? uniCreditsPerYear / 2
  const ccCredits = params.ccTerms * params.ccCreditsPerTerm
  const uniCredits =
    params.universityCreditsPerSemester != null
      ? params.universityCreditsPerSemester * universitySemesters
      : params.universityYears * uniCreditsPerYear

  const ccCost = ccRate != null ? ccCredits * ccRate : null

  let uniCost: number | null = null
  let uniPricingMethod: UniPricingMethod = 'none'
  let uniTuitionLabel: string | null = null
  let uniBillingMethodLabel: string | null = null
  let uniTuitionWarning: string | null = null

  const uniQuality = tuitionDataQuality(uni)
  const isFullTime = creditsPerSemester >= FULL_TIME_CREDITS_PER_TERM

  if (isFullTime && semesterFt != null) {
    uniPricingMethod = 'full_time_flat_band'
    uniCost = universitySemesters * semesterFt
    uniBillingMethodLabel = 'Full-time flat band'
    uniTuitionLabel = uniTf?.light_load_unit_billing
      ? 'Regular full-time MIT tuition + Student Life Fee; credits are a scenario input, not MIT units'
      : 'Full-time flat-band tuition + mandatory fees (≥ 12 cr/term)'
    void uniAnnual
  } else if (!isFullTime && uniRate != null) {
    uniPricingMethod = 'part_time_per_credit'
    uniCost = uniCredits * uniRate + (creditsPerSemester > 0 ? universitySemesters * (fixedPartTimeFees ?? 0) : 0)
    uniBillingMethodLabel = 'Part-time per-credit'
    uniTuitionLabel = `Part-time per-credit rate (< ${FULL_TIME_CREDITS_PER_TERM} cr/term)${fixedPartTimeFees ? ' plus published fixed fees per enrolled term' : ''}`
  } else if (uniAnnual && isFullTime) {
    uniPricingMethod = 'annual'
    uniCost = params.universityYears * uniAnnual.amountUsd
    uniBillingMethodLabel = 'Full-time annual (no semester table)'
    uniTuitionLabel = `${uniAnnual.label}${uniAnnual.includesFees ? ' (tuition + mandatory fees)' : ''}`
  } else if (!isFullTime && uniTf?.light_load_unit_billing) {
    uniTuitionWarning =
      'MIT light-load tuition is billed by MIT unit, not semester credit hour. No reduced-load university cost is modeled using the credits input.'
  } else if (!isFullTime && semesterFt != null && !uniRate) {
    uniTuitionWarning =
      'Only full-time semester/annual rates are published for this institution; part-time per-credit billing is not modeled.'
  } else if (uniQuality === 'partial') {
    uniTuitionWarning =
      'University tuition in this dataset is marked partial — official tables may require institutional review. No university total is included below.'
  } else {
    uniTuitionWarning =
      'No verified billing row matches your credit load (full-time flat band or part-time per-credit). University cost is omitted from the total.'
  }

  let totalCostUsd: number | null = null
  if (ccCost != null && uniCost != null) {
    totalCostUsd = ccCost + uniCost
  }

  const costEstimateComplete = ccCost != null && uniCost != null

  return {
    communityCollegeId: params.communityCollegeId,
    universityId: params.universityId,
    ccPerCreditUsd: ccRate,
    uniPerCreditUsd: uniRate,
    uniFullTimeSemesterUsd: semesterFt,
    uniPartTimeFixedFeesPerSemesterUsd: fixedPartTimeFees,
    uniAnnualTuition: uniAnnual,
    uniPricingMethod,
    uniBillingMethodLabel,
    ccTuitionLabel,
    uniTuitionLabel,
    ccCredits,
    uniCredits,
    universitySemesters,
    universityCreditsPerSemester: creditsPerSemester,
    ccCostUsd: ccCost,
    uniCostUsd: uniCost,
    totalCostUsd,
    costEstimateComplete,
    uniTuitionWarning,
    disclaimer:
      'Projected enrollment cost (not guaranteed degree-completion total) using verified published tuition: full-time (≥12 cr/term) uses flat semester rates when available; part-time uses credits/term × terms/yr × years × per-credit rate plus separately published fixed fees per enrolled term.',
  }
}