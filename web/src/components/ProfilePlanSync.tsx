import { useEffect, useRef } from 'react'
import { useProfile } from '../hooks/useProfile'
import { useAppData } from '../hooks/useAppData'
import { applyProfilePlanLifecycle } from '../lib/profilePlanLifecycle'

/** Revalidates semester plans when profile academic/pathway fields change. */
export function ProfilePlanSync() {
  const { activeProfile, upsertProfile } = useProfile()
  const { data } = useAppData()
  const prevRef = useRef<typeof activeProfile>(null)

  useEffect(() => {
    if (!activeProfile || !data?.courses) return
    const prev = prevRef.current
    if (prev && prev.id === activeProfile.id) {
      const synced = applyProfilePlanLifecycle(prev, activeProfile, data.courses)
      if (synced !== activeProfile) {
        prevRef.current = synced
        upsertProfile(synced)
        return
      }
    }
    prevRef.current = activeProfile
  }, [activeProfile, data?.courses, upsertProfile])

  return null
}