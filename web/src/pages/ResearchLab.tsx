import { useEffect, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { DataGate } from '../components/DataGate'
import { PageHeader } from '../components/PageHeader'
import { dataUrl } from '../lib/paths'

type BenchRow = {
  scenario_id: string
  archetype: string
  baseline_terms: number
  advanced_terms: number
  baseline_runtime_ms: number
  advanced_runtime_ms: number
}

export function ResearchLab() {
  const [rows, setRows] = useState<BenchRow[]>([])
  useEffect(() => {
    fetch(dataUrl('data/research/benchmark_results.json'))
      .then((r) => r.json())
      .then((d) => setRows(d.rows ?? []))
      .catch(() => setRows([]))
  }, [])

  return (
    <DataGate>
      {() => (
        <>
          <PageHeader
            title="Research Lab"
            description="Reproducible baseline vs optimizer benchmarks on synthetic fictional scenarios."
          />
          <p className="text-xs text-amber-800 dark:text-amber-200">
            Synthetic scenarios only — not real students. See Scenario Lab for archetype definitions.
          </p>
          <div className="mt-4 h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows}>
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
          <pre className="mt-4 max-h-64 overflow-auto rounded bg-zinc-100 p-3 text-xs dark:bg-zinc-900">
            {JSON.stringify(rows, null, 2)}
          </pre>
        </>
      )}
    </DataGate>
  )
}