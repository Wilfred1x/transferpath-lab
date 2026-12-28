import { useContext } from 'react'
import { ProfileContext } from '../context/profile-context'

export function useProfile() {
  const ctx = useContext(ProfileContext)
  if (!ctx) throw new Error('useProfile requires ProfileProvider')
  return ctx
}