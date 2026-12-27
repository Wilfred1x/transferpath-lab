import { useEffect, useState } from 'react'
import { DataGate } from '../components/DataGate'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { DATA_PATHS, dataUrl } from '../lib/paths'

interface QualityReport {
  valid: boolean
  schema_valid?: boolean
  error_count: number
  warning_count: number
  schema?: {
    valid: boolean
    error_count: number
    warning_count: number
    errors: string[]
    warnings: string[]
  }
  completeness?: {
    warning_count: number
    warnings: string[]
    metrics?: Record<string, unknown>
  }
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

  const metrics = quality?.completeness?.metrics

  return (
    <DataGate>
      {(data) => (
        <>
          <PageHeader
            title="Data Quality & Provenance Dashboard"
            description="Schema validation vs. data completeness coverage (v1.1.1). Retrieval date 2026-12-27 on provenance fields."
          />
          <div className="grid gap-4 md:grid-cols-2">
            <Card title="Schema & structural validation">
              {quality?.schema ? (
                <dl className="grid grid-cols-2 gap-2 text-sm">
                  <dt>Schema valid</dt>
                  <dd>{quality.schema.valid ? 'Yes' : 'No'}</dd>
                  <dt>Structural errors</dt>
                  <dd>{quality.schema.error_count}</dd>
                  <dt>Structural warnings</dt>
                  <dd>{quality.schema.warning_count}</dd>
                </dl>
              ) : quality ? (
                <dl className="grid grid-cols-2 gap-2 text-sm">
                  <dt>Schema valid</dt>
                  <dd>{quality.valid ? 'Yes' : 'No'}</dd>
                  <dt>Errors</dt>
                  <dd>{quality.error_count}</dd>
                </dl>
              ) : (
                <p className="text-sm text-zinc-500">Quality report not loaded (run validate_data.py in CI).</p>
              )}
              {quality?.schema?.errors?.length ? (
                <ul className="mt-3 list-disc pl-5 text-xs text-red-700 dark:text-red-300">
                  {quality.schema.errors.slice(0, 8).map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                </ul>
              ) : null}
            </Card>
            <Card title="Data completeness coverage & warnings">
              {quality?.completeness ? (
                <>
                  <p
                    className={`mb-2 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                      quality.completeness.warning_count > 0
                        ? 'bg-amber-100 text-amber-950 dark:bg-amber-950 dark:text-amber-100'
                        : 'bg-teal-100 text-teal-950 dark:bg-teal-950 dark:text-teal-100'
                    }`}
                  >
                    {quality.completeness.warning_count} completeness warning
                    {quality.completeness.warning_count === 1 ? '' : 's'}
                  </p>
                  <dl className="grid grid-cols-2 gap-2 text-sm">
                    {metrics && typeof metrics.prerequisite_status_counts === 'object' ? (
                      <>
                        <dt>Prereq verified</dt>
                        <dd>
                          {String(
                            (metrics.prerequisite_status_counts as Record<string, number>).verified ?? '—',
                          )}
                        </dd>
                        <dt>Prereq verified none</dt>
                        <dd>
                          {String(
                            (metrics.prerequisite_status_counts as Record<string, number>).verified_none ?? '—',
                          )}
                        </dd>
                        <dt>Prereq unverified</dt>
                        <dd>
                          {String(
                            (metrics.prerequisite_status_counts as Record<string, number>).unverified_missing ??
                              '—',
                          )}
                        </dd>
                        <dt>Prereq verified %</dt>
                        <dd>{String(metrics.prerequisite_verified_coverage_percent ?? '—')}</dd>
                      </>
                    ) : null}
                    <dt>Tuition verified institutions</dt>
                    <dd>
                      {String(metrics?.institution_tuition_verified_count ?? '—')} /{' '}
                      {String(metrics?.institution_count ?? '—')}
                    </dd>
                    <dt>Structured pathway specs</dt>
                    <dd>
                      {String(metrics?.structured_pathway_spec_count ?? '—')} (
                      {String(metrics?.structured_pathway_coverage_percent ?? '—')}%)
                    </dd>
                  </dl>
                  <ul className="mt-3 list-disc pl-5 text-xs text-amber-900 dark:text-amber-100">
                    {quality.completeness.warnings.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="text-sm text-zinc-500">Completeness section unavailable.</p>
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