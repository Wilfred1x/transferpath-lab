import { useMemo, useState } from 'react'
import { DataGate } from '../components/DataGate'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { downloadText } from '../lib/download'
import { perCreditTotal, verifiedAnnualTuition } from '../engine/economicModel'
import { formatUsdOrUnknown } from '../lib/money'
import type { Institution } from '../types/data'
import {
  DEFAULT_COMPARE_WEIGHTS,
  compareUniversities,
  type CompareWeights,
} from '../engine/universityCompare'
import { officialUrlLabel } from '../lib/officialUrlLabel'

function ComparePanel({ institutions }: { institutions: Institution[] }) {
  const [selected, setSelected] = useState<string[]>(['bhcc', 'umass-boston', 'umass-amherst'])
  const [weights, setWeights] = useState<CompareWeights>({ ...DEFAULT_COMPARE_WEIGHTS })
  const comparison = useMemo(
    () => compareUniversities(institutions, selected, weights),
    [institutions, selected, weights],
  )

  return (
    <div>
      <Card title="Comparison weights">
        {(
          [
            ['tuition', 'Tuition (lower published rate scores higher)'],
            ['masstransfer', 'MassTransfer participation'],
            ['dataCompleteness', 'Data completeness in bundle'],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="mt-2 block text-sm">
            {label}
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={weights[key]}
              onChange={(e) => setWeights({ ...weights, [key]: Number(e.target.value) })}
              className="ml-2 w-32 align-middle"
              aria-valuetext={`${weights[key]}`}
            />
            <span className="ml-2 tabular-nums">{weights[key].toFixed(2)}</span>
          </label>
        ))}
        <button
          type="button"
          className="mt-4 rounded-lg border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-600"
          onClick={() => {
            const lines = ['rank,id,name,score,tuition_per_credit,masstransfer']
            comparison.forEach((row, i) => {
              lines.push(
                `${i + 1},${row.institution.id},"${row.institution.name}",${row.score.toFixed(4)},${row.tuitionPerCredit ?? ''},${row.masstransfer}`,
              )
            })
            downloadText('university-comparison.csv', lines.join('\n'))
          }}
        >
          Export comparison CSV
        </button>
      </Card>
      <Card title="User-defined weighted comparison (not an official ranking)" className="mt-4">
        <p className="mb-2 text-xs text-zinc-600 dark:text-zinc-400">
          Scores are decision-support only: you set the weights above. Unknown tuition is never treated as $0.
          MassTransfer participation and dataset completeness are not measures of institutional quality.
        </p>
        <ol className="list-decimal pl-5 text-sm">
          {comparison.map((row) => (
            <li key={row.institution.id} className="mb-2">
              <strong>{row.institution.name}</strong> — score {row.score.toFixed(3)}
              <ul className="list-disc pl-4 text-xs text-zinc-600 dark:text-zinc-400">
                {row.breakdown.map((b) => (
                  <li key={b.label}>
                    {b.label}: {b.weighted.toFixed(3)}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </Card>
      <Card title="Select institutions to compare" className="mt-4">
        <div className="flex flex-wrap gap-2">
          {institutions.map((inst) => (
            <label key={inst.id} className="flex items-center gap-1 text-sm">
              <input
                type="checkbox"
                checked={selected.includes(inst.id)}
                onChange={(e) =>
                  setSelected((prev) =>
                    e.target.checked ? [...prev, inst.id] : prev.filter((id) => id !== inst.id),
                  )
                }
              />
              {inst.name}
            </label>
          ))}
        </div>
      </Card>
    </div>
  )
}

export function UniversityExplorer() {
  const [filter, setFilter] = useState('')

  return (
    <DataGate>
      {(data) => {
        const list = data.institutions.filter(
          (i) =>
            !filter ||
            i.name.toLowerCase().includes(filter.toLowerCase()) ||
            i.type.includes(filter.toLowerCase()),
        )

        return (
          <>
            <PageHeader
              title="University Explorer & Comparison"
              description="Institution metadata and tuition from institutions.json. Weighted comparison uses only fields present in the dataset—no admission probability estimates."
            />
            <input
              aria-label="Filter institutions"
              className="mb-4 w-full max-w-md rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-950"
              placeholder="Filter by name or type…"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
            <div className="grid gap-6 lg:grid-cols-2">
              <Card title="Institution cards">
                <div className="grid gap-4 md:grid-cols-2">
                  {list.map((inst) => {
                    const rate = perCreditTotal(inst)
                    const annual = verifiedAnnualTuition(inst)
                    const tuitionProv = inst.tuition_fees?.provenance as { source_url?: string } | undefined
                    return (
                      <div key={inst.id} className="rounded-lg border border-zinc-200 p-3 text-sm dark:border-zinc-700">
                        <h3 className="font-semibold">{inst.name}</h3>
                        <p className="text-xs text-zinc-500">
                          {inst.type} · MassTransfer: {inst.masstransfer_participant ? 'yes' : 'no'}
                        </p>
                        <p className="mt-1">
                          Per-credit (official):{' '}
                          {rate != null ? `$${rate.toFixed(2)}` : formatUsdOrUnknown(null)}
                        </p>
                        {annual ? (
                          <p className="mt-1">
                            Annual published {annual.includesFees ? 'tuition + fees' : 'tuition only'}: {formatUsdOrUnknown(annual.amountUsd)}
                            <span className="block text-xs text-zinc-500">{annual.label}</span>
                          </p>
                        ) : null}
                        {typeof inst.tuition_fees?.notes === 'string' ? (
                          <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">{inst.tuition_fees.notes}</p>
                        ) : null}
                        {tuitionProv?.source_url ? (
                          <a className="mt-2 block text-teal-800 underline dark:text-teal-300" href={tuitionProv.source_url} target="_blank" rel="noreferrer">
                            Official tuition source
                          </a>
                        ) : null}
                        {inst.known_limitations?.length ? (
                          <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">{inst.known_limitations[0]}</p>
                        ) : null}
                        <ul className="mt-2">
                          {inst.official_urls.slice(0, 3).map((u) => (
                            <li key={u}>
                              <a className="text-teal-800 underline dark:text-teal-300" href={u} target="_blank" rel="noreferrer">
                                {officialUrlLabel(u, inst.name)}
                              </a>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )
                  })}
                </div>
              </Card>
              <ComparePanel institutions={data.institutions} />
            </div>
          </>
        )
      }}
    </DataGate>
  )
}