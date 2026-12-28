import { useEffect, useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { DataGate } from '../components/DataGate'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { downloadText } from '../lib/download'
import { dataUrl } from '../lib/paths'
import {
  isTermSentinel,
  rowsForComparativeChart,
  chartExclusionReason,
  toComparativeChartPoint,
  formatBaselineResults,
  formatOptimizerResults,
  scenarioStatusBadge,
  sentinelExplanation,
  SCHEDULER_HORIZON_TERMS,
  type BenchmarkRow,
} from '../engine/benchmarkDiagnostics'
import { useTheme } from '../context/ThemeContext'

type ExtendedRow = BenchmarkRow & {
  scenario_status?: string
  declared_status?: string
  course_pool_size?: number
  remaining_pool_size?: number
  remaining_pool_credits?: number
  baseline_scheduled_credits?: number
  advanced_scheduled_credits?: number
}

export function ResearchLab() {
  const { theme } = useTheme()
  const chartGrid = theme === 'dark' ? '#3f3f46' : '#e4e4e7'
  const chartText = theme === 'dark' ? '#e4e4e7' : '#3f3f46'
  const [rows, setRows] = useState<ExtendedRow[]>([])
  const [search, setSearch] = useState('')
  useEffect(() => {
    fetch(dataUrl('data/research/benchmark_results.json'))
      .then((r) => r.json())
      .then((d) => setRows(d.rows ?? []))
      .catch(() => setRows([]))
  }, [])

  const sentinels = useMemo(() => rows.filter((r) => isTermSentinel(r)), [rows])
  const comparable = useMemo(() => rowsForComparativeChart(rows), [rows])
  const excludedFromChart = useMemo(
    () => rows.filter((r) => chartExclusionReason(r) !== ''),
    [rows],
  )
  const infeasible = useMemo(() => rows.filter((r) => r.scenario_status === 'infeasible'), [rows])
  const chartData = useMemo(() => comparable.map(toComparativeChartPoint), [comparable])
  const filteredTable = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return rows
    return rows.filter(
      (r) =>
        r.scenario_id.toLowerCase().includes(q) ||
        r.archetype.toLowerCase().includes(q) ||
        String(r.baseline_terms).includes(q) ||
        (r.scenario_status ?? '').includes(q),
    )
  }, [rows, search])

  const exportCsv = () => {
    const header =
      'scenario_id,archetype,scenario_status,course_pool_size,remaining_pool_credits,baseline_terms,advanced_terms,baseline_scheduled_credits,advanced_scheduled_credits,term_horizon_sentinel,baseline_cost_usd,advanced_cost_usd,course_pool_filter'
    const lines = filteredTable.map((r) =>
      [
        r.scenario_id,
        r.archetype,
        r.scenario_status ?? '',
        r.course_pool_size ?? '',
        r.remaining_pool_credits ?? '',
        r.baseline_terms,
        r.advanced_terms,
        r.baseline_scheduled_credits ?? '',
        r.advanced_scheduled_credits ?? '',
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
            description="Reproducible baseline vs optimizer benchmarks on synthetic fictional scenarios (decision-support only)."
          />
          <p className="text-xs text-amber-800 dark:text-amber-200">
            Synthetic scenarios only — not real students. Valid runs use scoped pathway or subject pools (5–15 courses;
            <strong> not identical credit totals across archetypes</strong>). BHCC costs use actual scheduled credits
            &times; published per-credit rate (not flat 12 cr/term). Runs hitting the {SCHEDULER_HORIZON_TERMS}-term
            horizon are classified as <code>incomplete_cutoff</code> and excluded from comparison charts.
          </p>
          {sentinels.length > 0 ? (
            <Card title="41-term horizon sentinels" className="mt-4 border-amber-300 dark:border-amber-800">
              <ul className="list-disc space-y-2 pl-5 text-sm">
                {sentinels.map((r) => (
                  <li key={r.scenario_id}>{sentinelExplanation(r)}</li>
                ))}
              </ul>
            </Card>
          ) : (
            <p className="mt-2 text-sm text-teal-800 dark:text-teal-200">
              No 41-term horizon sentinels in the current benchmark bundle.
            </p>
          )}
          {infeasible.length ? (
            <Card title="Infeasible scenarios (by design)" className="mt-4">
              <p className="text-sm">
                {infeasible.map((r) => r.scenario_id).join(', ')} — not included in the term-comparison chart.
              </p>
            </Card>
          ) : null}
          {excludedFromChart.length ? (
            <Card title="Excluded from term-comparison chart" className="mt-4 border-zinc-300 dark:border-zinc-600">
              <p className="mb-2 text-xs tpl-muted">
                Scenarios below appear in the benchmark table with &ldquo;unavailable&rdquo; or infeasible labels, but are
                not plotted as bars (never coerced to 0). The chart includes only rows where baseline and optimizer term
                counts are both feasible ({comparable.length} of {rows.length} scenarios).
              </p>
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {excludedFromChart.map((r) => (
                  <li key={r.scenario_id}>
                    <span className="font-mono text-xs">{r.scenario_id}</span>
                    <span className="tpl-muted"> — {chartExclusionReason(r)}</span>
                    <span className="ml-1 text-xs text-zinc-500 dark:text-zinc-400">
                      (table: {formatBaselineResults(r)} / {formatOptimizerResults(r)})
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
          <div className="mt-4 h-96">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ left: 8, right: 16, top: 8, bottom: 8 }}>
                <CartesianGrid stroke={chartGrid} strokeDasharray="3 3" />
                <XAxis
                  type="number"
                  tick={{ fill: chartText, fontSize: 11 }}
                  label={{ value: 'Terms scheduled', position: 'insideBottom', offset: -2, fill: chartText }}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={140}
                  tick={{ fontSize: 11, fill: chartText }}
                  interval={0}
                />
                <Tooltip
                  formatter={(value, name) => [value, name]}
                  labelFormatter={(label) => `Scenario: syn-${label}`}
                />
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
              <table className="tpl-table w-full text-left text-xs">
                <thead>
                  <tr>
                    <th>Scenario</th>
                    <th>Status</th>
                    <th>Baseline results</th>
                    <th>Optimizer results</th>
                    <th>Sentinel</th>
                    <th>Pool (n / cr)</th>
                    <th className="tabular-nums">Baseline cost (actual cr)</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTable.map((r) => (
                    <tr key={r.scenario_id}>
                      <td className="font-mono text-[11px]">{r.scenario_id}</td>
                      <td>
                        {(() => {
                          const b = scenarioStatusBadge(r.scenario_status)
                          return (
                            <span className={`rounded-full px-1.5 py-0.5 ${b.className}`}>{b.label}</span>
                          )
                        })()}
                      </td>
                      <td className="p-1 tabular-nums">{formatBaselineResults(r)}</td>
                      <td className="p-1 tabular-nums">{formatOptimizerResults(r)}</td>
                      <td className="p-1">{isTermSentinel(r) ? 'yes' : 'no'}</td>
                      <td className="p-1">{r.course_pool_filter} ({r.course_pool_size ?? '—'} / {r.remaining_pool_credits ?? '—'} cr)</td>
                      <td className="p-1 tabular-nums">{r.baseline_cost_usd != null ? `$${r.baseline_cost_usd.toLocaleString()}` : '—'}</td>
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