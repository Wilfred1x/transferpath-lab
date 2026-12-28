import type { PlanIssue } from './planValidation'

export type PlannerHeuristicMode = 'manual_drag' | 'validation_only'

import { CONDITIONAL_FEASIBILITY_LABEL, type FeasibilityQualification } from './scheduleQualification'

export interface PlannerHeuristicBanner {
  state: 'empty' | 'arranging' | 'feasible' | 'conditional' | 'blocked'
  mode: PlannerHeuristicMode
  feasibility: 'unknown' | 'feasible' | 'conditional' | 'infeasible'
  assumptions: string[]
  message: string
}

export function buildPlannerHeuristicBanner(input: {
  poolCount: number
  scheduledCount: number
  issues: PlanIssue[]
  maxCreditsPerTerm: number
  feasibilityQualification?: FeasibilityQualification
  unverifiedPrereqCourseCount?: number
}): PlannerHeuristicBanner {
  const errors = input.issues.filter((i) => i.severity === 'error')
  const assumptions = [
    `Up to ${input.maxCreditsPerTerm} credits per term (your setting)`,
    'Checks use catalog prerequisite rules where verified',
    'Alternative course choices from the pathway map are already resolved in your course list',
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

  if (
    input.feasibilityQualification === 'conditional_on_available_data' &&
    (input.unverifiedPrereqCourseCount ?? 0) > 0
  ) {
    return {
      state: 'conditional',
      mode: 'manual_drag',
      feasibility: 'conditional',
      assumptions: [
        ...assumptions,
        `${input.unverifiedPrereqCourseCount} planned course(s): prerequisite information not verified in the bundled catalog`,
      ],
      message: `${CONDITIONAL_FEASIBILITY_LABEL}: ${input.scheduledCount} course(s) fit your plan so far, but ${input.unverifiedPrereqCourseCount} need prerequisite confirmation in the official BHCC catalog.`,
    }
  }

  return {
    state: 'feasible',
    mode: 'manual_drag',
    feasibility: 'feasible',
    assumptions,
    message: `Your plan includes ${input.scheduledCount} course(s) that pass prerequisite and credit checks with the data available.`,
  }
}