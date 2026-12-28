import type { Course, EquivalencyRecord, Institution, Pathway } from '../types/data'
import type { ScheduleResult } from '../engine/scheduler'

export const ADVISOR_CONFIRMATION_QUESTIONS = [
  'Does my selected MassTransfer A2B pathway still match the catalog year on record?',
  'Which remaining courses must be taken at BHCC vs. after transfer per department policy?',
  'Are developmental math placements satisfied before I register for college-level courses?',
  'Will repeated or withdrawn courses affect my transfer GPA or credit limits?',
  'How do residency and last-credit rules apply at my destination university?',
  'Which courses require departmental permission or portfolio review?',
  'Are there application deadlines and financial aid milestones I must meet this term?',
]

export interface AdvisorReportPayload {
  generatedAt: string
  profileLabel: string
  pathwayName: string | null
  unofficialNotice: string
  completedCourseIds: string[]
  remainingCourseIds: string[]
  schedule: ScheduleResult | null
  contactEmail: string
  retrievalDateNote: string
}

export function buildAdvisorReportJson(payload: AdvisorReportPayload): string {
  return JSON.stringify(payload, null, 2)
}

export function buildAdvisorReportCsv(
  courses: Course[],
  completed: string[],
  remaining: string[],
): string {
  const byId = Object.fromEntries(courses.map((c) => [c.id, c]))
  const lines = ['status,course_id,code,title,credits']
  for (const id of completed) {
    const c = byId[id]
    if (!c) continue
    lines.push(`completed,${id},"${c.code}","${c.title.replace(/"/g, '""')}",${c.credits ?? 'unverified'}`)
  }
  for (const id of remaining) {
    const c = byId[id]
    if (!c) continue
    lines.push(`remaining,${id},"${c.code}","${c.title.replace(/"/g, '""')}",${c.credits ?? 'unverified'}`)
  }
  return lines.join('\n')
}

export function buildCorrectionReportJson(input: {
  reporterNote: string
  recordType: string
  recordId: string
  suggestedFix: string
  sourcesConsulted: string[]
}): string {
  return JSON.stringify(
    {
      platform: 'TransferPath Lab',
      unofficial: true,
      contact: 'wilfred.assolloh@bhcc.edu',
      submitted_via: 'local_export_only',
      created_at: new Date().toISOString(),
      ...input,
    },
    null,
    2,
  )
}

export function citationFooter(institutions: Institution[], pathways: Pathway[], equivalencies: EquivalencyRecord[]): string {
  const dates = new Set<string>()
  for (const i of institutions) dates.add(i.provenance.retrieval_date)
  for (const p of pathways) dates.add(p.provenance.retrieval_date)
  for (const e of equivalencies.slice(0, 5)) dates.add(e.provenance.retrieval_date)
  return `Data retrieval dates in bundle: ${[...dates].sort().join(', ')}. Verify at official URLs before acting.`
}