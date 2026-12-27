import type { Institution } from '../types/data'
import { projectTransferCosts } from './economicModel'

export interface ScenarioKnobs {
  ccTerms: number
  ccCreditsPerTerm: number
  universityYears: number
  universityId: string
  tuitionMultiplierCc: number
  tuitionMultiplierUni: number
  includeSummer: boolean
  summerExtraTerms: number
  opportunityCostPerTermUsd: number
}

export interface ScenarioPoint {
  label: string
  ccCostUsd: number | null
  uniCostUsd: number | null
  opportunityCostUsd: number
  totalUsd: number | null
  costComplete: boolean
  equivalentEducationalOutcome: boolean
  outcomeNote: string | null
}

function scaleCost(base: number | null, multiplier: number): number | null {
  if (base == null) return null
  return base * multiplier
}

function sumNullable(parts: Array<number | null>): { total: number | null; complete: boolean } {
  let total = 0
  for (const p of parts) {
    if (p == null) return { total: null, complete: false }
    total += p
  }
  return { total, complete: true }
}

function baseCosts(institutions: Institution[], knobs: ScenarioKnobs) {
  const base = projectTransferCosts(institutions, {
    communityCollegeId: 'bhcc',
    universityId: knobs.universityId,
    ccTerms: knobs.ccTerms,
    ccCreditsPerTerm: knobs.ccCreditsPerTerm,
    universityYears: knobs.universityYears,
  })
  const cc = scaleCost(base.ccCostUsd, knobs.tuitionMultiplierCc)
  const uni = scaleCost(base.uniCostUsd, knobs.tuitionMultiplierUni)
  const summerTuition =
    knobs.includeSummer && cc != null ? cc * 0.25 * knobs.summerExtraTerms : knobs.includeSummer ? null : 0
  return { cc, uni, summerTuition, baseComplete: base.costEstimateComplete }
}

function makePoint(input: {
  label: string
  cc: number | null
  uni: number | null
  opp: number
  summer: number | null
  baseComplete: boolean
  equivalentEducationalOutcome: boolean
  outcomeNote: string | null
}): ScenarioPoint {
  const ccTotal = input.cc != null && input.summer != null ? input.cc + input.summer : input.cc
  const parts = sumNullable([ccTotal, input.uni, input.opp])
  return {
    label: input.label,
    ccCostUsd: ccTotal,
    uniCostUsd: input.uni,
    opportunityCostUsd: input.opp,
    totalUsd: parts.total,
    costComplete: parts.complete && input.baseComplete,
    equivalentEducationalOutcome: input.equivalentEducationalOutcome,
    outcomeNote: input.outcomeNote,
  }
}

/** Deterministic sensitivity sweeps for Scenario Lab (uses published tuition only). */
export function runScenarioSensitivity(institutions: Institution[], knobs: ScenarioKnobs): ScenarioPoint[] {
  const points: ScenarioPoint[] = []
  const terms = knobs.ccTerms + (knobs.includeSummer ? knobs.summerExtraTerms : 0)
  const opp = knobs.opportunityCostPerTermUsd * terms

  const baseline = baseCosts(institutions, knobs)
  points.push(
    makePoint({
      label: 'Baseline',
      cc: baseline.cc,
      uni: baseline.uni,
      summer: baseline.summerTuition,
      opp,
      baseComplete: baseline.baseComplete,
      equivalentEducationalOutcome: true,
      outcomeNote: null,
    }),
  )

  const fewerCredits = baseCosts(institutions, {
    ...knobs,
    ccCreditsPerTerm: Math.max(6, knobs.ccCreditsPerTerm - 3),
    ccTerms: knobs.ccTerms + 1,
  })
  points.push(
    makePoint({
      label: 'Fewer credits/term (+1 CC term)',
      cc: fewerCredits.cc,
      uni: fewerCredits.uni,
      summer: 0,
      opp: knobs.opportunityCostPerTermUsd * (knobs.ccTerms + 1),
      baseComplete: fewerCredits.baseComplete,
      equivalentEducationalOutcome: false,
      outcomeNote: 'Credit load and term count differ from baseline; not an equivalent time-to-degree comparison.',
    }),
  )

  const tuitionUp = baseCosts(institutions, {
    ...knobs,
    tuitionMultiplierCc: 1.1,
    tuitionMultiplierUni: 1.1,
  })
  points.push(
    makePoint({
      label: '+10% published tuition (illustrative sensitivity)',
      cc: tuitionUp.cc,
      uni: tuitionUp.uni,
      summer: tuitionUp.summerTuition,
      opp,
      baseComplete: tuitionUp.baseComplete,
      equivalentEducationalOutcome: true,
      outcomeNote: 'Hypothetical tuition sensitivity; not a published institutional rate.',
    }),
  )

  const earlyTransfer = baseCosts(institutions, {
    ...knobs,
    ccTerms: Math.max(1, knobs.ccTerms - 1),
    universityYears: knobs.universityYears + 0.5,
  })
  points.push(
    makePoint({
      label: 'Earlier transfer (−1 CC term, +0.5 uni year)',
      cc: earlyTransfer.cc,
      uni: earlyTransfer.uni,
      summer: 0,
      opp: knobs.opportunityCostPerTermUsd * Math.max(1, knobs.ccTerms - 1),
      baseComplete: earlyTransfer.baseComplete,
      equivalentEducationalOutcome: false,
      outcomeNote:
        'Changes total credits per year and term mix; educational pathway length may differ from baseline.',
    }),
  )

  return points
}