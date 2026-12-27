import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { DataGate } from '../components/DataGate'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { projectTransferCosts } from '../engine/economicModel'

export function EconomicSimulator() {
  const [ccTerms, setCcTerms] = useState(4)
  const [ccCredits, setCcCredits] = useState(12)
  const [uniYears, setUniYears] = useState(2)
  const [uniId, setUniId] = useState('umass-amherst')

  return (
    <DataGate>
      {(data) => {
        const projection = projectTransferCosts(data.institutions, {
          communityCollegeId: 'bhcc',
          universityId: uniId,
          ccTerms,
          ccCreditsPerTerm: ccCredits,
          universityYears: uniYears,
        })
        const chartData = [
          { name: 'BHCC (est.)', amount: projection.ccCostUsd ?? 0 },
          { name: 'University (est.)', amount: projection.uniCostUsd ?? 0 },
        ].filter((d) => d.amount > 0)

        return (
          <>
            <PageHeader
              title="Economic Simulator"
              description={projection.disclaimer || 'Tuition projection using institutions.json per-credit fields.'}
            />
            <div className="grid gap-4 lg:grid-cols-2">
              <Card title="Inputs">
                <label className="block text-sm">
                  CC terms at BHCC
                  <input
                    type="number"
                    min={1}
                    className="mt-1 w-full rounded border border-zinc-300 px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950"
                    value={ccTerms}
                    onChange={(e) => setCcTerms(Number(e.target.value))}
                  />
                </label>
                <label className="mt-3 block text-sm">
                  Credits per CC term
                  <input
                    type="number"
                    min={1}
                    className="mt-1 w-full rounded border border-zinc-300 px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950"
                    value={ccCredits}
                    onChange={(e) => setCcCredits(Number(e.target.value))}
                  />
                </label>
                <label className="mt-3 block text-sm">
                  Years at university (after transfer)
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    className="mt-1 w-full rounded border border-zinc-300 px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950"
                    value={uniYears}
                    onChange={(e) => setUniYears(Number(e.target.value))}
                  />
                </label>
                <label className="mt-3 block text-sm">
                  University
                  <select
                    className="mt-1 w-full rounded border border-zinc-300 px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950"
                    value={uniId}
                    onChange={(e) => setUniId(e.target.value)}
                  >
                    {data.institutions
                      .filter((i) => i.type === 'public_university')
                      .map((i) => (
                        <option key={i.id} value={i.id}>
                          {i.name}
                        </option>
                      ))}
                  </select>
                </label>
              </Card>
              <Card title="Projection">
                {projection.error ? (
                  <p className="text-sm text-red-700">{projection.error}</p>
                ) : (
                  <dl className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <dt>BHCC per credit</dt>
                      <dd>{projection.ccPerCreditUsd != null ? `$${projection.ccPerCreditUsd}` : 'n/a'}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>University per credit</dt>
                      <dd>{projection.uniPerCreditUsd != null ? `$${projection.uniPerCreditUsd}` : 'n/a'}</dd>
                    </div>
                    <div className="flex justify-between border-t border-zinc-200 pt-2 font-semibold dark:border-zinc-700">
                      <dt>Total (where rates known)</dt>
                      <dd>
                        {projection.totalCostUsd != null ? `$${projection.totalCostUsd.toLocaleString()}` : 'Incomplete data'}
                      </dd>
                    </div>
                  </dl>
                )}
                {chartData.length > 0 ? (
                  <div className="mt-4 h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip formatter={(v) => `$${Number(v).toLocaleString()}`} />
                        <Bar dataKey="amount" fill="#0f766e" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="mt-4 text-sm text-zinc-500">Chart requires at least one known per-credit rate.</p>
                )}
              </Card>
            </div>
          </>
        )
      }}
    </DataGate>
  )
}