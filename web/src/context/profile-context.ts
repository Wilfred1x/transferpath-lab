import { createContext } from 'react'
import type { AcademicProfile, SavedDashboard } from '../types/data'

export interface ProfileContextValue {
  dashboard: SavedDashboard
  activeProfile: AcademicProfile | null
  setActiveProfileId: (id: string | null) => void
  upsertProfile: (profile: AcademicProfile) => void
  deleteProfile: (id: string) => void
  importJson: (text: string) => void
  exportJson: () => string
  resetStorage: () => void
  loadSyntheticDemo: (id: string) => boolean
  demoProfiles: AcademicProfile[]
  createBlankProfile: () => AcademicProfile
}

export const ProfileContext = createContext<ProfileContextValue | null>(null)