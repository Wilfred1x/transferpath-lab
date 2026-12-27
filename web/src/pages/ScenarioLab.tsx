import { useEffect, useState } from 'react'
import { PageHeader } from '../components/PageHeader'
import { dataUrl } from '../lib/paths'

export function ScenarioLab() {
  const [payload, setPayload] = useState<{ label?: string; archetypes?: unknown[] } | null>(null)
  useEffect(() => {
    fetch(dataUrl('data/synthetic/scenarios.json'))
      .then((r) => r.json())
      .then(setPayload)
      .catch(() => setPayload(null))
  }, [])

  return (
    <>
      <PageHeader title="Scenario Lab" description={payload?.label ?? 'Loading synthetic scenarios…'} />
      <pre className="overflow-auto rounded bg-zinc-100 p-3 text-xs dark:bg-zinc-900">{JSON.stringify(payload, null, 2)}</pre>
    </>
  )
}