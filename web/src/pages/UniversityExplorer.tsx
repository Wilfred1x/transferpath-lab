import { useState } from 'react'
import { DataGate } from '../components/DataGate'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { perCreditTotal } from '../engine/economicModel'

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
              title="University Explorer"
              description="Institution metadata and tuition fields from institutions.json. Null tuition values indicate data not captured in this release."
            />
            <input
              className="mb-4 w-full max-w-md rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-950"
              placeholder="Filter by name or type…"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
            <div className="grid gap-4 md:grid-cols-2">
              {list.map((inst) => {
                const rate = perCreditTotal(inst)
                return (
                  <Card key={inst.id}>
                    <h3 className="font-semibold">{inst.name}</h3>
                    <p className="text-xs text-zinc-500">
                      {inst.type} · MassTransfer: {inst.masstransfer_participant ? 'yes' : 'no'}
                    </p>
                    <p className="mt-2 text-sm">
                      Per-credit (where published): {rate != null ? `$${rate.toFixed(2)}` : 'not in dataset'}
                    </p>
                    {inst.known_limitations?.length ? (
                      <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">{inst.known_limitations[0]}</p>
                    ) : null}
                    <ul className="mt-2 text-sm">
                      {inst.official_urls.slice(0, 3).map((u) => (
                        <li key={u}>
                          <a className="text-teal-700 underline dark:text-teal-400" href={u} target="_blank" rel="noreferrer">
                            {u}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </Card>
                )
              })}
            </div>
          </>
        )
      }}
    </DataGate>
  )
}