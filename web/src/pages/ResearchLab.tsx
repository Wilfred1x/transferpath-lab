import { useEffect, useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { DataGate } from '../components/DataGate'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { downloadText } from '../lib/download'
import { dataUrl } from '../lib/paths'
import {
  isTermSentinel,
  rowsForComparison,
  sentinelExplanation,
  SCHEDULER_HORIZON_TERMS,
  type BenchmarkRow,
} from '../engine/benchmarkDiagnostics'

export function ResearchLab() {
  const [rows, setRows] = useState<BenchmarkRow[]>([])
  const [search, setSearch] = useState('')
  useEffect(() => {
    fetch(dataUrl('data/research/benchmark_results.json'))
      .then((r) => r.json())
      .then((d) => setRows(d.rows ?? []))
      .catch(() => setRows([]))
  }, [])

  const sentinels = useMemo(() => rows.filter((r) => isTermSentinel(r)), [rows])
  const comparable = useMemo(() => rowsForComparison(rows), [rows])
  const filteredTable = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return rows
    return rows.filter(
      (r) =>
        r.scenario_id.toLowerCase().includes(q) ||
        r.archetype.toLowerCase().includes(q) ||
        String(r.baseline_terms).includes(q),
    )
  }, [rows, search])

  const exportCsv = () => {
    const header =
      'scenario_id,archetype,baseline_terms,advanced_terms,term_horizon_sentinel,baseline_cost_usd,advanced_cost_usd,course_pool_filter'
    const lines = filteredTable.map((r) =>
      [
        r.scenario_id,
        r.archetype,
        r.baseline_terms,
        r.advanced_terms,
        isTermSentinel(r),
        r.baseline_cost_usd ?? '',
        r.advanced_cost_usd ?? '',
        r.course_pool_filter ?? '',
      ].join(','),
    )
    downloadText('benchmark-results.csv', [header, ...lines].join('\n'))
  }

  const exportJson = () => {
    downloadText('benchmark-results-filtered.json', JSON.stringify({ rows: filteredTable }, null, 2))
  }

  return (
    <DataGate>
      {() => (
        <>
          <PageHeader
            title="Research Lab"
            description="Reproducible baseline vs optimizer benchmarks on synthetic fictional scenarios (v1.1.0 diagnostics)."
          />
          <p className="text-xs text-amber-800 dark:text-amber-200">
            Synthetic scenarios only — not real students. Runs that hit the {SCHEDULER_HORIZON_TERMS}-term scheduler
            horizon (often 41 terms with course_pool_filter ALL) are excluded from comparison charts.
          </p>
          {sentinels.length > 0 ? (
            <Card title="41-term horizon sentinels" className="mt-4 border-amber-300 dark:border-amber-800">
              <ul className="list-disc space-y-2 pl-5 text-sm">
                {sentinels.map((r) => (
                  <li key={r.scenario_id}>{sentinelExplanation(r)}</li>
                ))}
              </ul>
            </Card>
          ) : null}
          <div className="mt-4 h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparable}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="scenario_id" hide />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="baseline_terms" fill="#64748b" name="Baseline terms" />
                <Bar dataKey="advanced_terms" fill="#0f766e" name="Optimizer terms" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <Card title="Benchmark table" className="mt-4">
            <div className="mb-3 flex flex-wrap gap-2">
              <input
                type="search"
                className="min-w-[12rem] flex-1 rounded border border-zinc-300 px-2 py-1 text-sm dark:border-zinc-600 dark:bg-zinc-950"
                placeholder="Search scenarios"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <button type="button" className="rounded border px-3 py-1 text-sm" onClick={exportCsv}>
                Export CSV
              </button>
              <button type="button" className="rounded border px-3 py-1 text-sm" onClick={exportJson}>
                Export JSON
              </button>
            </div>
            <div className="max-h-96 overflow-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-200 dark:border-zinc-700">
                    <th className="p-1">Scenario</th>
                    <th className="p-1">Baseline terms</th>
                    <th className="p-1">Sentinel</th>
                    <th className="p-1">Pool</th>
                    <th className="p-1">Baseline cost</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTable.map((r) => (
                    <tr key={r.scenario_id} className="border-b border-zinc-100 dark:border-zinc-800">
                      <td className="p-1 font-mono">{r.scenario_id}</td>
                      <td className="p-1 tabular-nums">{r.baseline_terms}</td>
                      <td className="p-1">{isTermSentinel(r) ? 'Yes' : 'No'}</td>
                      <td className="p-1">{r.course_pool_filter ?? '—'}</td>
                      <td className="p-1 tabular-nums">
                        {r.baseline_cost_usd == null ? '—' : `$${r.baseline_cost_usd.toLocaleString()}`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </DataGate>
  )
}