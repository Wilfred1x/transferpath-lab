import { describe, expect, it } from 'vitest'
import { compareUniversities } from './universityCompare'
import type { Institution } from '../types/data'

const baseProv = {
  source_institution: 'x',
  source_url: 'https://example.com',
  publication_date: null,
  retrieval_date: '2026-12-27',
  catalog_year: null,
  effective_date: null,
  record_version: '1',
  verification_status: 'verified',
  known_limitations: [],
  collection_method: 'test',
}

const inst = (id: string, rate: number | null, mt: boolean): Institution => ({
  id,
  name: id,
  type: 'public_university',
  masstransfer_participant: mt,
  official_urls: rate != null ? ['https://example.com'] : [],
  tuition_fees: rate != null ? { per_credit: { total_usd: rate } } : {},
  provenance: baseProv,
})

describe('compareUniversities', () => {
  it('ranks lower tuition higher when weighted', () => {
    const rows = compareUniversities([inst('cheap', 200, true), inst('costly', 800, true)], ['cheap', 'costly'])
    expect(rows[0]!.institution.id).toBe('cheap')
  })
})