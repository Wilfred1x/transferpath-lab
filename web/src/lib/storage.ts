import type { AcademicProfile, SavedDashboard } from '../types/data'

export const STORAGE_KEY = 'transferpath-lab-dashboard-v1'
export const ONBOARDING_DRAFT_KEY = 'transferpath-lab-onboarding-draft-v1'

export const DASHBOARD_SCHEMA_VERSION = 2

export function emptyDashboard(): SavedDashboard {
  return {
    version: DASHBOARD_SCHEMA_VERSION,
    profiles: [],
    activeProfileId: null,
    updatedAt: new Date().toISOString(),
  }
}

function migrateDashboard(parsed: SavedDashboard): SavedDashboard {
  let next = { ...parsed }
  if (!next.version || next.version < 2) {
    next = { ...next, version: DASHBOARD_SCHEMA_VERSION }
  }
  return next
}

export function loadDashboard(): SavedDashboard {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyDashboard()
    const parsed = JSON.parse(raw) as SavedDashboard
    if (!parsed.version || !Array.isArray(parsed.profiles)) return emptyDashboard()
    const migrated = migrateDashboard(parsed)
    if (migrated.version !== parsed.version) saveDashboard(migrated)
    return migrated
  } catch {
    return emptyDashboard()
  }
}

export interface OnboardingDraft {
  step: number
  profile: AcademicProfile
}

export function loadOnboardingDraft(): OnboardingDraft | null {
  try {
    const raw = sessionStorage.getItem(ONBOARDING_DRAFT_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as OnboardingDraft
    if (typeof parsed.step !== 'number' || !parsed.profile?.id) return null
    return parsed
  } catch {
    return null
  }
}

export function saveOnboardingDraft(draft: OnboardingDraft): void {
  sessionStorage.setItem(ONBOARDING_DRAFT_KEY, JSON.stringify(draft))
}

export function clearOnboardingDraft(): void {
  sessionStorage.removeItem(ONBOARDING_DRAFT_KEY)
}

export function saveDashboard(dashboard: SavedDashboard): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...dashboard, updatedAt: new Date().toISOString() }))
}

export function exportDashboardJson(dashboard: SavedDashboard): string {
  return JSON.stringify(dashboard, null, 2)
}

export function importDashboardJson(text: string): SavedDashboard {
  const parsed = JSON.parse(text) as SavedDashboard
  if (!parsed.version || !Array.isArray(parsed.profiles)) {
    throw new Error('Invalid dashboard export format')
  }
  const profiles = parsed.profiles.map((p) => ({
    ...p,
    synthetic: Boolean(p.synthetic),
    completedCourseIds: Array.isArray(p.completedCourseIds) ? p.completedCourseIds.filter((id) => typeof id === 'string') : [],
    grades: p.grades && typeof p.grades === 'object' ? p.grades : {},
    pathwayId: typeof p.pathwayId === 'string' || p.pathwayId === null ? p.pathwayId : null,
    destinationInstitutionId:
      typeof p.destinationInstitutionId === 'string' || p.destinationInstitutionId === null
        ? p.destinationInstitutionId
        : null,
  }))
  return migrateDashboard({ ...parsed, profiles })
}

export function newProfileId(): string {
  return `profile-${crypto.randomUUID()}`
}

export function blankProfile(): AcademicProfile {
  return {
    id: newProfileId(),
    label: 'My profile',
    synthetic: false,
    name: '',
    completedCourseIds: [],
    grades: {},
    pathwayId: null,
    destinationInstitutionId: null,
    notes: '',
  }
}