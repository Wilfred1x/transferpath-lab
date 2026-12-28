import { describe, expect, it } from 'vitest'
import {
  attemptStatus,
  gradePasses,
  isIncomplete,
  normalizeGrade,
  passingCompletedSet,
} from './academicProgress'
import { projectTransferCosts } from './economicModel'
import type { Institution } from '../types/data'

const SAMPLE_INSTITUTIONS: Institution[] = [
  {
    id: 'bhcc',
    name: 'Bunker Hill Community College',
    type: 'community_college',
    state: 'MA',
    mass_transfer_participant: true,
    tuition_fees: {
      ay_label: 'Spring 2027 (per-credit table, Massachusetts in-state)',
      per_credit: {
        tuition_usd: 24,
        mandatory_fees_usd: 265,
        total_usd: 289,
      },
      provenance: {
        source_institution: 'Bunker Hill Community College',
        source_url: 'https://www.bhcc.edu/tuition/',
        retrieval_date: '2026-12-27',
        verification_status: 'verified',
      },
    },
  },
  {
    id: 'mit',
    name: 'MIT',
    type: 'private_university',
    state: 'MA',
    mass_transfer_participant: false,
    tuition_fees: null,
  },
] as unknown as Institution[]

describe('Audit remediation regression tests', () => {
  it('treats I / INC / INCOMPLETE as incomplete and non-passing', () => {
    for (const raw of ['I', 'i', 'INC', 'inc', 'Incomplete', 'INCOMPLETE']) {
      expect(normalizeGrade(raw)).toBe('I')
      expect(isIncomplete(raw)).toBe(true)
      expect(attemptStatus(raw)).toBe('incomplete')
      expect(gradePasses(raw)).toBe(false)
      expect(gradePasses(raw, 'D')).toBe(false)
    }
  })

  it('excludes F, W, I, IP, and D- (below D) from passingCompletedSet', () => {
    const completed = ['MAT 181', 'MAT 281', 'ENG 111', 'CSC 120', 'PHY 251', 'CHM 201']
    const grades = {
      'MAT 181': 'F',
      'MAT 281': 'W',
      'ENG 111': 'I',
      'CSC 120': 'IP',
      'PHY 251': 'D-',
      'CHM 201': 'C',
    }
    const passed = passingCompletedSet(
      new Set(completed),
      grades,
      Object.fromEntries(completed.map((c) => [c, 'D'])),
    )
    expect(passed.has('CHM 201')).toBe(true)
    for (const id of ['MAT 181', 'MAT 281', 'ENG 111', 'CSC 120', 'PHY 251']) {
      expect(passed.has(id)).toBe(false)
    }
  })

  it('rejects negative numeric inputs in projectTransferCosts', () => {
    const res = projectTransferCosts(SAMPLE_INSTITUTIONS, {
      communityCollegeId: 'bhcc',
      universityId: 'mit',
      ccTerms: -1,
      ccCreditsPerTerm: 12,
      universityYears: 2,
    })
    expect(res.error).toMatch(/negative/i)
    expect(res.ccCostUsd).toBeNull()
    expect(res.uniCostUsd).toBeNull()
    expect(res.totalCostUsd).toBeNull()
    expect(res.costEstimateComplete).toBe(false)
  })

  it('keeps unknown university tuition null instead of $0 or partial total', () => {
    const res = projectTransferCosts(SAMPLE_INSTITUTIONS, {
      communityCollegeId: 'bhcc',
      universityId: 'mit',
      ccTerms: 4,
      ccCreditsPerTerm: 12,
      universityYears: 2,
    })
    expect(res.uniCostUsd).toBeNull()
    expect(res.totalCostUsd).toBeNull()
    expect(res.costEstimateComplete).toBe(false)
    expect(res.ccCostUsd).toBe(4 * 12 * 289)
  })
})
