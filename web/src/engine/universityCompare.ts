import type { Institution } from '../types/data'
import { perCreditTotal } from './economicModel'

export interface CompareWeights {
  tuition: number
  masstransfer: number
  dataCompleteness: number
}

export const DEFAULT_COMPARE_WEIGHTS: CompareWeights = {
  tuition: 0.4,
  masstransfer: 0.35,
  dataCompleteness: 0.25,
}

export interface CompareRow {
  institution: Institution
  score: number
  tuitionPerCredit: number | null
  masstransfer: boolean
  dataScore: number
  breakdown: { label: string; weighted: number }[]
}

function tuitionScore(rate: number | null): number {
  if (rate == null) return 0
  const capped = Math.min(rate, 2000)
  return 1 - capped / 2000
}

function dataCompletenessScore(inst: Institution): number {
  let pts = 0
  if (perCreditTotal(inst) != null) pts += 0.5
  if (inst.official_urls.length) pts += 0.25
  if (inst.transfer_admissions_urls?.length) pts += 0.25
  return pts
}

export function compareUniversities(
  institutions: Institution[],
  ids: string[],
  weights: CompareWeights = DEFAULT_COMPARE_WEIGHTS,
): CompareRow[] {
  const wSum = weights.tuition + weights.masstransfer + weights.dataCompleteness
  const norm = wSum > 0 ? wSum : 1
  const picked = institutions.filter((i) => ids.includes(i.id))
  return picked
    .map((institution) => {
      const tuitionPerCredit = perCreditTotal(institution)
      const tScore = tuitionScore(tuitionPerCredit)
      const mScore = institution.masstransfer_participant ? 1 : 0
      const dScore = dataCompletenessScore(institution)
      const breakdown = [
        { label: 'Tuition (lower better)', weighted: (weights.tuition / norm) * tScore },
        { label: 'MassTransfer participation', weighted: (weights.masstransfer / norm) * mScore },
        { label: 'Published data in dataset', weighted: (weights.dataCompleteness / norm) * dScore },
      ]
      const score = breakdown.reduce((a, b) => a + b.weighted, 0)
      return {
        institution,
        score,
        tuitionPerCredit,
        masstransfer: institution.masstransfer_participant,
        dataScore: dScore,
        breakdown,
      }
    })
    .sort((a, b) => b.score - a.score)
}