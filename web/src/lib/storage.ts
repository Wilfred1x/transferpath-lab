import type { AcademicProfile, SavedDashboard } from '../types/data'

export const STORAGE_KEY = 'transferpath-lab-dashboard-v1'

export function emptyDashboard(): SavedDashboard {
  return {
    version: 1,
    profiles: [],
    activeProfileId: null,
    updatedAt: new Date().toISOString(),
  }
}

export function loadDashboard(): SavedDashboard {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyDashboard()
    const parsed = JSON.parse(raw) as SavedDashboard
    if (!parsed.version || !Array.isArray(parsed.profiles)) return emptyDashboard()
    return parsed
  } catch {
    return emptyDashboard()
  }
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
  return parsed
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
    destinationInstitutionId: 'umass-amherst',
    notes: '',
  }
}