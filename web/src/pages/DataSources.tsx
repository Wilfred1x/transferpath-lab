import { useEffect, useState } from 'react'
import { DataGate } from '../components/DataGate'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { DATA_PATHS, dataUrl } from '../lib/paths'

interface QualityReport {
  valid: boolean
  error_count: number
  warning_count: number
  stats?: Record<string, number | string>
}

export function DataSources() {
  const [quality, setQuality] = useState<QualityReport | null>(null)
  const [registryCount, setRegistryCount] = useState<number | null>(null)

  useEffect(() => {
    fetch(dataUrl('data/processed/data_quality_report.json'))
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => setQuality(j))
      .catch(() => setQuality(null))
    fetch(dataUrl('data/institutions/source_registry.json'))
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => setRegistryCount(Array.isArray(j?.sources) ? j.sources.length : null))
      .catch(() => setRegistryCount(null))
  }, [])

  return (
    <DataGate>
      {(data) => (
        <>
          <PageHeader
            title="Data Quality & Provenance Dashboard"
            description="Static JSON copied from the repository data/ folder (v1.1.0). Retrieval date 2026-12-27 on provenance fields."
          />
          <div className="grid gap-4 md:grid-cols-2">
            <Card title="Validation summary">
              {quality ? (
                <dl className="grid grid-cols-2 gap-2 text-sm">
                  <dt>Schema valid</dt>
                  <dd>{quality.valid ? 'Yes' : 'No'}</dd>
                  <dt>Errors</dt>
                  <dd>{quality.error_count}</dd>
                  <dt>Warnings</dt>
                  <dd>{quality.warning_count}</dd>
                  {quality.stats
                    ? Object.entries(quality.stats).map(([k, v]) => (
                        <span key={k} className="contents">
                          <dt>{k}</dt>
                          <dd>{String(v)}</dd>
                        </span>
                      ))
                    : null}
                </dl>
              ) : (
                <p className="text-sm text-zinc-500">Quality report not loaded (run validate_data.py in CI).</p>
              )}
            </Card>
            <Card title="Source registry">
              <p className="text-sm">
                Registered sources in bundle: {registryCount ?? '—'}
              </p>
              <a className="mt-2 inline-block text-sm text-teal-700 underline" href={dataUrl('data/institutions/source_registry.json')}>
                View source_registry.json
              </a>
            </Card>
          </div>
          <Card title="Bundled files" className="mt-4">
            <ul className="list-disc pl-5 text-sm">
              {Object.entries(DATA_PATHS).map(([k, v]) => (
                <li key={k}>
                  <code>{v}</code>
                </li>
              ))}
            </ul>
          </Card>
          <Card title="Catalog notice" className="mt-4">
            <p className="text-sm">{data.catalogNotice}</p>
          </Card>
          <Card title="Sample course provenance" className="mt-4">
            <pre className="overflow-x-auto text-xs">{JSON.stringify(data.courses[0]?.provenance, null, 2)}</pre>
          </Card>
        </>
      )}
    </DataGate>
  )
}