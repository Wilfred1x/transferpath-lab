import { describe, expect, it } from 'vitest'
import reqsJson from '../../public/data/degree_requirements/pathway_requirements.json'
import { passingCompletedSet } from '../engine/academicProgress'
import type { PathwayRequirementsFile } from '../engine/requirementGroups'
import { summarizeMandatoryGroupProgress } from './pathwayProgress'

describe('authoritative pathway group progress (v1.3.0)', () => {
  const reqs = reqsJson as PathwayRequirementsFile
  const econSpec = reqs.pathways['pathway-econ-umass']!

  it('ECO 201 + ECO 202 → 2/3 mandatory groups (66.7%)', () => {
    const grades = { 'bhcc:ECO201': 'A', 'bhcc:ECO202': 'B' }
    const completed = passingCompletedSet(new Set(['bhcc:ECO201', 'bhcc:ECO202']), grades)
    const view = summarizeMandatoryGroupProgress({
      spec: econSpec,
      completed,
      evaluationAvailable: true,
    })
    expect(view.fractionLabel).toBe('2/3')
    expect(view.percent).toBe(66.7)
    expect(view.pathwayMappedComplete).toBe(false)
  })

  it('counts ONE_OF group once when multiple alternatives completed', () => {
    const completed = passingCompletedSet(
      new Set(['bhcc:ECO201', 'bhcc:ECO202', 'bhcc:MAT181', 'bhcc:MAT281']),
      { 'bhcc:ECO201': 'A', 'bhcc:ECO202': 'A', 'bhcc:MAT181': 'B', 'bhcc:MAT281': 'B' },
    )
    const view = summarizeMandatoryGroupProgress({ spec: econSpec, completed, evaluationAvailable: true })
    expect(view.mandatoryGroupsSatisfied).toBe(3)
    expect(view.mandatoryGroupsTotal).toBe(3)
    expect(view.pathwayMappedComplete).toBe(true)
  })

  it('excludes RECOMMENDED groups from mandatory totals', () => {
    const completed = passingCompletedSet(new Set(['bhcc:MAT197']), { 'bhcc:MAT197': 'A' })
    const view = summarizeMandatoryGroupProgress({ spec: econSpec, completed, evaluationAvailable: true })
    expect(view.mandatoryGroupsTotal).toBe(3)
    expect(view.mandatoryGroupsSatisfied).toBe(0)
  })

  it('failed and withdrawn courses do not satisfy groups', () => {
    const completed = passingCompletedSet(
      new Set(['bhcc:ECO201', 'bhcc:ECO202']),
      { 'bhcc:ECO201': 'F', 'bhcc:ECO202': 'W' },
    )
    const view = summarizeMandatoryGroupProgress({ spec: econSpec, completed, evaluationAvailable: true })
    expect(view.mandatoryGroupsSatisfied).toBe(0)
  })

  it('returns Unavailable without a documented spec', () => {
    const view = summarizeMandatoryGroupProgress({
      spec: undefined,
      completed: new Set(),
      evaluationAvailable: false,
    })
    expect(view.status).toBe('unavailable')
    expect(view.percentLabel).toBe('Unavailable')
  })
})