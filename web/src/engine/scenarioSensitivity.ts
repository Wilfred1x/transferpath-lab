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
  ccCostUsd: number
  uniCostUsd: number
  opportunityCostUsd: number
  totalUsd: number
}

function baseCosts(institutions: Institution[], knobs: ScenarioKnobs) {
  const base = projectTransferCosts(institutions, {
    communityCollegeId: 'bhcc',
    universityId: knobs.universityId,
    ccTerms: knobs.ccTerms,
    ccCreditsPerTerm: knobs.ccCreditsPerTerm,
    universityYears: knobs.universityYears,
  })
  const cc = (base.ccCostUsd ?? 0) * knobs.tuitionMultiplierCc
  const uni = (base.uniCostUsd ?? 0) * knobs.tuitionMultiplierUni
  const summerTuition = knobs.includeSummer ? cc * 0.25 * knobs.summerExtraTerms : 0
  return { cc, uni, summerTuition }
}

/** Deterministic sensitivity sweeps for Scenario Lab (uses published tuition only). */
export function runScenarioSensitivity(institutions: Institution[], knobs: ScenarioKnobs): ScenarioPoint[] {
  const points: ScenarioPoint[] = []
  const terms = knobs.ccTerms + (knobs.includeSummer ? knobs.summerExtraTerms : 0)
  const opp = knobs.opportunityCostPerTermUsd * terms

  const baseline = baseCosts(institutions, knobs)
  points.push({
    label: 'Baseline',
    ccCostUsd: baseline.cc + baseline.summerTuition,
    uniCostUsd: baseline.uni,
    opportunityCostUsd: opp,
    totalUsd: baseline.cc + baseline.summerTuition + baseline.uni + opp,
  })

  const fewerCredits = baseCosts(institutions, {
    ...knobs,
    ccCreditsPerTerm: Math.max(6, knobs.ccCreditsPerTerm - 3),
    ccTerms: knobs.ccTerms + 1,
  })
  points.push({
    label: 'Fewer credits/term (+1 CC term)',
    ccCostUsd: fewerCredits.cc,
    uniCostUsd: fewerCredits.uni,
    opportunityCostUsd: knobs.opportunityCostPerTermUsd * (knobs.ccTerms + 1),
    totalUsd:
      fewerCredits.cc +
      fewerCredits.uni +
      knobs.opportunityCostPerTermUsd * (knobs.ccTerms + 1),
  })

  const tuitionUp = baseCosts(institutions, {
    ...knobs,
    tuitionMultiplierCc: 1.1,
    tuitionMultiplierUni: 1.1,
  })
  points.push({
    label: '+10% published tuition (illustrative)',
    ccCostUsd: tuitionUp.cc,
    uniCostUsd: tuitionUp.uni,
    opportunityCostUsd: opp,
    totalUsd: tuitionUp.cc + tuitionUp.uni + opp,
  })

  const earlyTransfer = baseCosts(institutions, {
    ...knobs,
    ccTerms: Math.max(1, knobs.ccTerms - 1),
    universityYears: knobs.universityYears + 0.5,
  })
  points.push({
    label: 'Earlier transfer (−1 CC term, +0.5 uni year)',
    ccCostUsd: earlyTransfer.cc,
    uniCostUsd: earlyTransfer.uni,
    opportunityCostUsd: knobs.opportunityCostPerTermUsd * Math.max(1, knobs.ccTerms - 1),
    totalUsd:
      earlyTransfer.cc +
      earlyTransfer.uni +
      knobs.opportunityCostPerTermUsd * Math.max(1, knobs.ccTerms - 1),
  })

  return points
}