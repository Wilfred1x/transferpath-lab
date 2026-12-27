import { useEffect, useState } from 'react'
import { DATA_PATHS, dataUrl } from '../lib/paths'
import type { Course, EquivalencyRecord, Institution, Pathway } from '../types/data'
import type { PathwayRequirementsFile } from '../engine/requirementGroups'

export interface AppDatasets {
  institutions: Institution[]
  courses: Course[]
  equivalencies: EquivalencyRecord[]
  pathways: Pathway[]
  pathwayRequirements: PathwayRequirementsFile
  catalogNotice: string
}

export function useDataLoader() {
  const [data, setData] = useState<AppDatasets | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const [instRes, catRes, eqRes, pwRes, reqRes] = await Promise.all([
          fetch(dataUrl(DATA_PATHS.institutions)),
          fetch(dataUrl(DATA_PATHS.bhccCatalog)),
          fetch(dataUrl(DATA_PATHS.equivalencies)),
          fetch(dataUrl(DATA_PATHS.pathways)),
          fetch(dataUrl(DATA_PATHS.pathwayRequirements)),
        ])
        if (!instRes.ok || !catRes.ok || !eqRes.ok || !pwRes.ok || !reqRes.ok) {
          throw new Error('Failed to load public datasets')
        }
        const instJson = await instRes.json()
        const catJson = await catRes.json()
        const eqJson = await eqRes.json()
        const pwJson = await pwRes.json()
        const reqJson = (await reqRes.json()) as PathwayRequirementsFile
        if (cancelled) return
        setData({
          institutions: instJson.institutions,
          courses: catJson.courses,
          equivalencies: eqJson.records,
          pathways: pwJson.pathways,
          pathwayRequirements: reqJson,
          catalogNotice: catJson.unofficial_notice ?? '',
        })
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Load failed')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [])

  return { data, error, loading }
}