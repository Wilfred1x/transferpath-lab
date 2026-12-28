import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { SYNTHETIC_DEMO_PROFILES } from '../data/demoProfiles'
import { blankProfile, DASHBOARD_SCHEMA_VERSION, importDashboardJson, loadDashboard, saveDashboard } from '../lib/storage'
import type { AcademicProfile, SavedDashboard } from '../types/data'

interface ProfileContextValue {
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

const ProfileContext = createContext<ProfileContextValue | null>(null)

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [dashboard, setDashboard] = useState<SavedDashboard>(() => loadDashboard())

  const persist = useCallback((next: SavedDashboard) => {
    saveDashboard(next)
    setDashboard(next)
  }, [])

  const activeProfile = useMemo(() => {
    if (!dashboard.activeProfileId) return null
    return dashboard.profiles.find((p) => p.id === dashboard.activeProfileId) ?? null
  }, [dashboard])

  const upsertProfile = useCallback(
    (profile: AcademicProfile) => {
      const idx = dashboard.profiles.findIndex((p) => p.id === profile.id)
      const profiles = [...dashboard.profiles]
      if (idx >= 0) profiles[idx] = profile
      else profiles.push(profile)
      persist({
        ...dashboard,
        profiles,
        activeProfileId: profile.id,
      })
    },
    [dashboard, persist],
  )

  const deleteProfile = useCallback(
    (id: string) => {
      const profiles = dashboard.profiles.filter((p) => p.id !== id)
      const activeProfileId = dashboard.activeProfileId === id ? (profiles[0]?.id ?? null) : dashboard.activeProfileId
      persist({ ...dashboard, profiles, activeProfileId })
    },
    [dashboard, persist],
  )

  const value: ProfileContextValue = {
    dashboard,
    activeProfile,
    setActiveProfileId: (id) => persist({ ...dashboard, activeProfileId: id }),
    upsertProfile,
    deleteProfile,
    importJson: (text) => persist(importDashboardJson(text)),
    exportJson: () => JSON.stringify(dashboard, null, 2),
    resetStorage: () =>
      persist({
        version: DASHBOARD_SCHEMA_VERSION,
        profiles: [],
        activeProfileId: null,
        updatedAt: new Date().toISOString(),
      }),
    loadSyntheticDemo: (id) => {
      const demo = SYNTHETIC_DEMO_PROFILES.find((p) => p.id === id)
      if (!demo) return false
      const existing = dashboard.profiles.find((p) => p.synthetic && p.label === demo.label)
      if (existing) {
        persist({ ...dashboard, activeProfileId: existing.id })
        return true
      }
      const nextId = `${demo.id}-${Date.now()}`
      upsertProfile({ ...demo, id: nextId })
      return true
    },
    demoProfiles: SYNTHETIC_DEMO_PROFILES,
    createBlankProfile: blankProfile,
  }

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>
}

export function useProfile() {
  const ctx = useContext(ProfileContext)
  if (!ctx) throw new Error('useProfile requires ProfileProvider')
  return ctx
}