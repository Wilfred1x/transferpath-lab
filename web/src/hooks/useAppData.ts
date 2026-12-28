import { useDataLoader } from './useDataLoader'

export function useAppData() {
  const { data, error, loading } = useDataLoader()
  return { data, error, loading }
}