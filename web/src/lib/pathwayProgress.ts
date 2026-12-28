/**
 * Authoritative mandatory requirement-group progress for partial transfer-pathway maps.
 * Used by Overview, Degree Audit, Semester Planner, Pathway Builder, and Transfer Tracker.
 */
import { pathwayProgress, type PathwayRequirementSpec } from '../engine/requirementGroups'

export type PathwayProgressStatus = 'unavailable' | 'in_progress' | 'complete'

export interface MandatoryGroupProgressView {
  status: PathwayProgressStatus
  mandatoryGroupsSatisfied: number
  mandatoryGroupsTotal: number
  /** One decimal place (e.g. 66.7); null when unavailable. */
  percent: number | null
  fractionLabel: string
  percentLabel: string
  pathwayMappedComplete: boolean
}

export interface PathwayProgressContext {
  /** Structured requirement spec resolved for the active pathway. */
  spec?: PathwayRequirementSpec | null
  /** Passing completed course IDs (grades applied). */
  completed: Set<string>
  /** Equivalency pathway id resolved and pathway–destination pair is usable. */
  evaluationAvailable: boolean
}

const UNAVAILABLE: MandatoryGroupProgressView = {
  status: 'unavailable',
  mandatoryGroupsSatisfied: 0,
  mandatoryGroupsTotal: 0,
  percent: null,
  fractionLabel: '—',
  percentLabel: 'Unavailable',
  pathwayMappedComplete: false,
}

export function summarizeMandatoryGroupProgress(ctx: PathwayProgressContext): MandatoryGroupProgressView {
  if (!ctx.evaluationAvailable || !ctx.spec) return { ...UNAVAILABLE }

  const p = pathwayProgress(ctx.spec, ctx.completed)
  if (p.mandatoryGroupsTotal === 0) return { ...UNAVAILABLE }

  const percent = Math.round((p.mandatoryGroupsSatisfied / p.mandatoryGroupsTotal) * 1000) / 10
  return {
    status: p.pathwayMappedComplete ? 'complete' : 'in_progress',
    mandatoryGroupsSatisfied: p.mandatoryGroupsSatisfied,
    mandatoryGroupsTotal: p.mandatoryGroupsTotal,
    percent,
    fractionLabel: `${p.mandatoryGroupsSatisfied}/${p.mandatoryGroupsTotal}`,
    percentLabel: `${percent}%`,
    pathwayMappedComplete: p.pathwayMappedComplete,
  }
}