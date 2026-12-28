export interface Provenance {
  source_institution: string
  source_url: string
  publication_date: string | null
  retrieval_date: string
  catalog_year: string | null
  effective_date: string | null
  record_version: string
  verification_status: string
  known_limitations: string[]
  collection_method: string
}

export interface Institution {
  id: string
  name: string
  type: string
  masstransfer_participant: boolean
  official_urls: string[]
  tuition_fees?: Record<string, unknown>
  transfer_admissions_urls?: string[]
  provenance: Provenance
  known_limitations?: string[]
  course_equivalency_default_classification?: string
}

export interface PrereqAst {
  kind: string
  course_id?: string
  course_code?: string
  children?: PrereqAst[]
}

export type PrerequisiteStatus = 'verified' | 'verified_none' | 'unverified_missing'

export interface Course {
  id: string
  institution_id: string
  code: string
  title: string
  credits: number | null
  college_level: boolean
  developmental?: boolean
  is_developmental?: boolean
  counts_toward_degree_credits?: boolean
  prerequisites_ast: PrereqAst | null
  prerequisite_status?: PrerequisiteStatus
  prerequisite_verification_source_url?: string | null
  corequisites_ast?: PrereqAst | null
  provenance: Provenance
}

export interface EquivalencyRecord {
  id: string
  source_course_id: string
  source_institution_id: string
  destination_institution_id: string
  destination_course_code: string
  destination_course_title: string
  source_credits: number
  destination_credits_awarded: number
  classification: string
  degree_applicable: boolean
  pathway_id: string
  provenance: Provenance
}

export interface Pathway {
  id: string
  type: string
  name: string
  origin_institution_id: string
  origin_program: string
  destination_institution_id: string
  destination_program: string
  degree_type?: string
  minimum_gpa?: number | null
  minimum_credits_associate?: number | null
  equivalency_pathway_id?: string
  masstransfer_rv?: number
  pathway_url: string
  advisor_notes?: string[]
  provenance: Provenance
}

export interface PlannedTerm {
  id: string
  label: string
  courseIds: string[]
}

export interface AcademicProfile {
  id: string
  label: string
  synthetic: boolean
  name: string
  completedCourseIds: string[]
  grades: Record<string, string>
  /** Optional repeat attempts (chronological) for earned-credit de-duplication. */
  gradeAttemptsByCourse?: Record<string, string[]>
  pathwayId: string | null
  destinationInstitutionId: string | null
  notes: string
  /** User-built semester plan (browser-local only). */
  plannedTerms?: PlannedTerm[]
  /** Preserved when pathway, destination, or academic record changes invalidate the active plan. */
  previousPlanDraft?: PreviousPlanDraft
  maxCreditsPerTerm?: number
}

export interface PreviousPlanDraft {
  savedAt: string
  label: string
  plannedTerms: PlannedTerm[]
  reason: string
}

export interface SavedDashboard {
  version: number
  profiles: AcademicProfile[]
  activeProfileId: string | null
  updatedAt: string
}