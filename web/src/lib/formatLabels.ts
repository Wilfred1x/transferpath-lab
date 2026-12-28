import type { Institution, Pathway } from '../types/data'

const INSTITUTION_SHORT: Record<string, string> = {
  bhcc: 'BHCC',
  umb: 'UMass Boston',
  'umass-amherst': 'UMass Amherst',
  'umass-lowell': 'UMass Lowell',
  'umass-dartmouth': 'UMass Dartmouth',
}

const CLASSIFICATION_LABELS: Record<string, string> = {
  verified_direct: 'Verified direct equivalency',
  verified_gen_ed: 'General education',
  documented_elective: 'Documented elective',
  departmental_review_required: 'Departmental review required',
  institutional_review_required: 'Institutional review required',
  documented_non_transferable: 'Documented non-transferable',
  unknown: 'Unknown',
}

export function formatClassification(raw: string): string {
  return CLASSIFICATION_LABELS[raw] ?? raw.replace(/_/g, ' ')
}

export function institutionShortName(id: string, institutions?: Institution[]): string {
  const inst = institutions?.find((i) => i.id === id)
  if (inst) return inst.name.replace('University of Massachusetts ', 'UMass ').replace('Bunker Hill Community College', 'BHCC')
  return INSTITUTION_SHORT[id] ?? id
}

export function formatPathwayHeadline(pw: Pathway, institutions?: Institution[]): string {
  const dest = institutionShortName(pw.destination_institution_id, institutions)
  const program = pw.destination_program || pw.name.split('→').pop()?.trim() || 'Pathway'
  const origin = pw.origin_program?.trim()
  if (origin) {
    return `BHCC ${origin} → ${dest} — ${program}`
  }
  return `BHCC → ${dest} — ${program}`
}

export function pluralize(count: number, singular: string, plural?: string): string {
  const p = plural ?? `${singular}s`
  return `${count} ${count === 1 ? singular : p}`
}

export function formatScheduleTerms(termCount: number, maxCredits = 15): string {
  return `${pluralize(termCount, 'term')} @ max ${maxCredits} credits`
}

export function formatSavedTimestamp(iso: string | undefined): string {
  if (!iso) return 'Not saved yet'
  try {
    return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso))
  } catch {
    return iso
  }
}

export function formatAuditScope(scope: string): string {
  if (scope === 'partial_transfer_pathway') return 'Partial transfer-pathway audit'
  if (scope === 'complete_associate_degree') return 'Complete associate degree audit'
  return scope.replace(/_/g, ' ')
}