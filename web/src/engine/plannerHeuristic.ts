import type { PlanIssue } from './planValidation'

export type PlannerHeuristicMode = 'manual_drag' | 'validation_only'

export interface PlannerHeuristicBanner {
  state: 'empty' | 'arranging' | 'feasible' | 'blocked'
  mode: PlannerHeuristicMode
  feasibility: 'unknown' | 'feasible' | 'infeasible'
  assumptions: string[]
  message: string
}

export function buildPlannerHeuristicBanner(input: {
  poolCount: number
  scheduledCount: number
  issues: PlanIssue[]
  maxCreditsPerTerm: number
}): PlannerHeuristicBanner {
  const errors = input.issues.filter((i) => i.severity === 'error')
  const assumptions = [
    `Max ${input.maxCreditsPerTerm} credits per term (your assumption)`,
    'Greedy validation only — not a MILP optimizer',
    'Pathway OR-groups already collapsed in remaining pool',
  ]

  if (input.scheduledCount === 0 && input.poolCount === 0) {
    return {
      state: 'empty',
      mode: 'manual_drag',
      feasibility: 'unknown',
      assumptions,
      message: 'No remaining pathway courses to schedule. Add pathway courses or update your profile.',
    }
  }

  if (errors.length > 0) {
    return {
      state: 'blocked',
      mode: 'validation_only',
      feasibility: 'infeasible',
      assumptions,
      message: `Plan blocked: ${errors[0]?.message ?? 'Prerequisite or credit violation.'}`,
    }
  }

  if (input.scheduledCount === 0) {
    return {
      state: 'arranging',
      mode: 'manual_drag',
      feasibility: 'unknown',
      assumptions,
      message: `${input.poolCount} course(s) in pool — drag into terms; assumptions are not official institutional plans.`,
    }
  }

  return {
    state: 'feasible',
    mode: 'manual_drag',
    feasibility: 'feasible',
    assumptions,
    message: `Manual plan covers ${input.scheduledCount} course(s); validation passed under catalog prerequisites.`,
  }
}