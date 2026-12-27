import type { ReactNode } from 'react'
import { useDataLoader } from '../hooks/useDataLoader'

export function DataGate({ children }: { children: (data: NonNullable<ReturnType<typeof useDataLoader>['data']>) => ReactNode }) {
  const { data, error, loading } = useDataLoader()

  if (loading) {
    return <p className="text-sm text-zinc-600 dark:text-zinc-400">Loading verified public datasets…</p>
  }
  if (error || !data) {
    return (
      <p className="rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-100">
        Could not load datasets: {error ?? 'unknown error'}
      </p>
    )
  }
  return <>{children(data)}</>
}

export function useAppData() {
  const { data, error, loading } = useDataLoader()
  return { data, error, loading }
}