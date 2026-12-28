import { useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { DataGate } from '../components/DataGate'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { runScenarioSensitivity } from '../engine/scenarioSensitivity'
import { formatUsdOrUnknown } from '../lib/money'

export function ScenarioLab() {
  const [ccTerms, setCcTerms] = useState(4)
  const [ccCredits, setCcCredits] = useState(12)
  const [uniYears, setUniYears] = useState(2)
  const [uniId, setUniId] = useState('umass-amherst')
  const [summer, setSummer] = useState(false)
  const [summerTerms, setSummerTerms] = useState(1)
  const [oppCost, setOppCost] = useState(0)

  return (
    <DataGate>
      {(data) => {
        const points = runScenarioSensitivity(data.institutions, {
          ccTerms,
          ccCreditsPerTerm: ccCredits,
          universityYears: uniYears,
          universityId: uniId,
          tuitionMultiplierCc: 1,
          tuitionMultiplierUni: 1,
          includeSummer: summer,
          summerExtraTerms: summerTerms,
          opportunityCostPerTermUsd: oppCost,
        })
        const barData = points.map((p) => ({
          ...p,
          ccBar: p.costComplete ? p.ccCostUsd : null,
          uniBar: p.costComplete ? p.uniCostUsd : null,
          oppBar: p.costComplete ? p.opportunityCostUsd : null,
          totalLine: p.costComplete ? p.totalUsd : null,
        }))
        const hasIncomplete = points.some((p) => !p.costComplete)

        return (
          <>
            <PageHeader
              title="Scenario Lab"
              description="Deterministic sensitivity comparisons using published per-credit tuition from the bundled dataset. Opportunity cost is a user assumption only—not institutional data."
            />
            <p className="mb-4 text-sm text-amber-800 dark:text-amber-300" role="note">
              Synthetic archetype benchmarks are on Research Lab. This page models tuition and user-entered opportunity cost only.
            </p>
            <h2 className="sr-only">Scenario controls</h2>
            <div className="mb-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <label className="text-sm">
                CC terms
                <input
                  type="number"
                  min={1}
                  className="mt-1 w-full rounded border px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950"
                  value={ccTerms}
                  onChange={(e) => setCcTerms(Math.max(1, Number(e.target.value)))}
                />
              </label>
              <label className="text-sm">
                Credits per CC term
                <input
                  type="number"
                  min={1}
                  className="mt-1 w-full rounded border px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950"
                  value={ccCredits}
                  onChange={(e) => setCcCredits(Math.max(1, Number(e.target.value)))}
                />
              </label>
              <label className="text-sm">
                University years after transfer
                <input
                  type="number"
                  min={0}
                  step={0.5}
                  className="mt-1 w-full rounded border px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950"
                  value={uniYears}
                  onChange={(e) => setUniYears(Math.max(0, Number(e.target.value)))}
                />
              </label>
              <label className="text-sm">
                Destination university
                <select
                  className="mt-1 w-full rounded border px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950"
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
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={summer} onChange={(e) => setSummer(e.target.checked)} />
                Include summer enrollment (illustrative +25% CC tuition per summer term)
              </label>
              <label className="text-sm">
                Summer terms
                <input
                  type="number"
                  min={0}
                  disabled={!summer}
                  className="mt-1 w-full rounded border px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950"
                  value={summerTerms}
                  onChange={(e) => setSummerTerms(Math.max(0, Number(e.target.value)))}
                />
              </label>
              <label className="text-sm md:col-span-2">
                Opportunity cost per term (USD, user assumption)
                <input
                  type="number"
                  min={0}
                  className="mt-1 w-full rounded border px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950"
                  value={oppCost}
                  onChange={(e) => setOppCost(Math.max(0, Number(e.target.value)))}
                />
              </label>
            </div>
            {hasIncomplete ? (
              <p className="mb-3 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100" role="note">
                Scenarios with missing tuition or unequal outcomes show <strong>Unknown / Verify</strong> totals in the
                table. Stacked bars omit incomplete cost components so partial estimates cannot be read as full degree
                comparisons.
              </p>
            ) : null}
            <Card title="Total modeled cost by scenario (complete estimates only in chart)">
              <div className="h-72" aria-hidden={false}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                    <YAxis />
                    <Tooltip
                      formatter={(v, _name, props) => {
                        const row = props?.payload as { costComplete?: boolean } | undefined
                        if (v == null || Number.isNaN(Number(v))) return formatUsdOrUnknown(null)
                        return row?.costComplete === false ? `${formatUsdOrUnknown(Number(v))} (incomplete)` : formatUsdOrUnknown(Number(v))
                      }}
                    />
                    <Legend />
                    <Bar dataKey="ccBar" name="CC tuition (est.)" stackId="a" fill="#0f766e" />
                    <Bar dataKey="uniBar" name="University tuition (est.)" stackId="a" fill="#0369a1" />
                    <Bar dataKey="oppBar" name="Opportunity (user)" stackId="a" fill="#a16207" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <Card title="Total comparison (line)" className="mt-4">
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={barData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                    <YAxis />
                    <Tooltip
                      formatter={(v, _name, props) => {
                        const row = props?.payload as { costComplete?: boolean } | undefined
                        if (v == null || Number.isNaN(Number(v))) return formatUsdOrUnknown(null)
                        return row?.costComplete === false ? `${formatUsdOrUnknown(Number(v))} (incomplete)` : formatUsdOrUnknown(Number(v))
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="totalLine"
                      name="Total USD (complete only)"
                      stroke="#0f766e"
                      strokeWidth={2}
                      connectNulls={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <Card title="Scenario table" className="mt-4">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b dark:border-zinc-700">
                      <th scope="col" className="py-2 pr-2">
                        Scenario
                      </th>
                      <th scope="col">CC</th>
                      <th scope="col">University</th>
                      <th scope="col">Opportunity</th>
                      <th scope="col">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {points.map((p) => (
                      <tr key={p.label} className="border-b border-zinc-100 dark:border-zinc-800">
                        <td className="py-2 pr-2">
                          {p.label}
                          {p.outcomeNote ? (
                            <span className="mt-1 block text-xs text-amber-800 dark:text-amber-200">{p.outcomeNote}</span>
                          ) : null}
                          {!p.equivalentEducationalOutcome ? (
                            <span className="mt-1 block text-xs font-medium text-amber-900 dark:text-amber-100">
                              Unequal educational outcome vs baseline
                            </span>
                          ) : null}
                        </td>
                        <td>{formatUsdOrUnknown(p.ccCostUsd)}</td>
                        <td>{formatUsdOrUnknown(p.uniCostUsd)}</td>
                        <td>{formatUsdOrUnknown(p.opportunityCostUsd)}</td>
                        <td className="font-medium">
                          {p.costComplete ? formatUsdOrUnknown(p.totalUsd) : formatUsdOrUnknown(null)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        )
      }}
    </DataGate>
  )
}