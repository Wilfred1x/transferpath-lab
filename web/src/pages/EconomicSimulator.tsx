import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { DataGate } from '../components/DataGate'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { projectTransferCosts } from '../engine/economicModel'
import { formatUsdOrUnknown, parsePositiveInput } from '../lib/money'

function formatUsd(n: number | null | undefined): string {
  return formatUsdOrUnknown(n)
}

function CostKpi({
  label,
  value,
  large,
}: {
  label: string
  value: string
  large?: boolean
}) {
  return (
    <div className="tpl-kpi">
      <p className="tpl-label">{label}</p>
      <p className={large ? 'text-2xl font-bold tabular-nums text-zinc-900 dark:text-zinc-50' : 'tpl-kpi-value'}>
        {value}
      </p>
    </div>
  )
}

export function EconomicSimulator() {
  const [ccTerms, setCcTerms] = useState(4)
  const [ccCredits, setCcCredits] = useState(12)
  const [uniYears, setUniYears] = useState(2)
  const [uniCreditsPerTerm, setUniCreditsPerTerm] = useState(15)
  const [uniId, setUniId] = useState('umass-amherst')

  return (
    <DataGate>
      {(data) => {
        const uni = data.institutions.find((i) => i.id === uniId)
        const projection = projectTransferCosts(data.institutions, {
          communityCollegeId: 'bhcc',
          universityId: uniId,
          ccTerms,
          ccCreditsPerTerm: ccCredits,
          universityYears: uniYears,
          universityCreditsPerSemester: uniCreditsPerTerm,
        })
        const chartData = [
          projection.ccCostUsd != null
            ? { name: 'BHCC (direct)', amount: projection.ccCostUsd, fill: '#0f766e' }
            : null,
          projection.uniCostUsd != null
            ? { name: 'University', amount: projection.uniCostUsd, fill: '#4f46e5' }
            : null,
        ].filter((d): d is { name: string; amount: number; fill: string } => d != null)

        const partTimeCheck =
          uniId === 'umass-amherst' &&
          uniCreditsPerTerm === 6 &&
          uniYears === 2 &&
          projection.uniCostUsd === 30156

        return (
          <>
            <PageHeader
              title="Economic Simulator"
              description={projection.disclaimer}
            />
            <div className="mb-4 grid gap-3 sm:grid-cols-3">
              <CostKpi label="BHCC tuition (modeled)" value={formatUsd(projection.ccCostUsd)} />
              <CostKpi
                label={`${uni?.name?.replace('University of Massachusetts ', 'UMass ') ?? 'University'} tuition (modeled)`}
                value={formatUsd(projection.uniCostUsd)}
              />
              <CostKpi
                label={projection.costEstimateComplete ? 'Enrollment total' : 'Total (incomplete)'}
                value={formatUsd(projection.totalCostUsd)}
                large
              />
            </div>
            {partTimeCheck ? (
              <p className="mb-4 text-xs text-teal-800 dark:text-teal-200">
                Verified: UMass Amherst part-time at 6 credits/semester × 2 years matches bundled $1,256.50/credit →{' '}
                {formatUsd(30156)} university tuition.
              </p>
            ) : null}
            {projection.uniTuitionWarning ? (
              <p className="mb-4 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
                {projection.uniTuitionWarning}
              </p>
            ) : null}
            <div className="grid gap-4 lg:grid-cols-2">
              <Card title="Inputs (your planning assumptions)">
                <button
                  type="button"
                  className="mb-3 tpl-btn-secondary text-xs"
                  onClick={() => {
                    setUniId('umass-amherst')
                    setUniCreditsPerTerm(6)
                    setUniYears(2)
                  }}
                >
                  Load UMass Amherst part-time check (6 cr/sem, 2 years)
                </button>
                <p className="mb-3 text-[11px] tpl-muted">
                  Assumptions only — not financial aid, fees beyond published tuition rows, or equal educational outcomes
                  across scenarios.
                </p>
                <label className="block text-sm">
                  CC terms at BHCC
                  <input
                    type="number"
                    min={1}
                    className="tpl-input mt-1 w-full"
                    value={ccTerms}
                    onChange={(e) => setCcTerms(Math.max(1, parsePositiveInput(Number(e.target.value), ccTerms)))}
                  />
                </label>
                <label className="mt-3 block text-sm">
                  Credits per CC term (assumption)
                  <input
                    type="number"
                    min={1}
                    className="tpl-input mt-1 w-full"
                    value={ccCredits}
                    onChange={(e) => setCcCredits(Math.max(1, parsePositiveInput(Number(e.target.value), ccCredits)))}
                  />
                </label>
                <label className="mt-3 block text-sm">
                  University credits per term (assumption)
                  <input
                    type="number"
                    min={1}
                    className="tpl-input mt-1 w-full"
                    value={uniCreditsPerTerm}
                    onChange={(e) =>
                      setUniCreditsPerTerm(Math.max(1, parsePositiveInput(Number(e.target.value), uniCreditsPerTerm)))
                    }
                  />
                </label>
                <label className="mt-3 block text-sm">
                  Years at university after transfer (assumption)
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    className="tpl-input mt-1 w-full"
                    value={uniYears}
                    onChange={(e) => setUniYears(Math.max(0, parsePositiveInput(Number(e.target.value), uniYears)))}
                  />
                </label>
                <label className="mt-3 block text-sm">
                  University
                  <select
                    className="tpl-input mt-1 w-full"
                    value={uniId}
                    onChange={(e) => setUniId(e.target.value)}
                  >
                    {data.institutions
                      .filter((i) => i.type !== 'community_college')
                      .map((i) => (
                        <option key={i.id} value={i.id}>
                          {i.name}
                        </option>
                      ))}
                  </select>
                </label>
              </Card>
              <Card title="Verified tuition basis">
                {projection.error ? (
                  <p className="text-sm text-red-700">{projection.error}</p>
                ) : (
                  <dl className="space-y-3 text-sm">
                    <div>
                      <dt className="font-medium text-teal-800 dark:text-teal-300">BHCC direct cost (per credit)</dt>
                      <dd className="mt-1 text-zinc-700 dark:text-zinc-300">
                        {projection.ccPerCreditUsd != null
                          ? `${formatUsd(projection.ccPerCreditUsd)} per credit`
                          : 'Not in dataset'}
                        {projection.ccTuitionLabel ? (
                          <span className="block text-xs text-zinc-500">{projection.ccTuitionLabel}</span>
                        ) : null}
                      </dd>
                      <dd className="text-xs text-zinc-500">
                        {projection.ccCredits} credits × rate → {formatUsd(projection.ccCostUsd)}
                      </dd>
                    </div>
                    <div className="border-t border-zinc-200 pt-3 dark:border-zinc-700">
                      <dt className="font-medium text-indigo-800 dark:text-indigo-300">
                        {uni?.name ?? 'University'} tuition
                      </dt>
                      {projection.uniBillingMethodLabel ? (
                        <dd className="text-xs font-medium text-indigo-900 dark:text-indigo-200">
                          Billing method: {projection.uniBillingMethodLabel}
                        </dd>
                      ) : null}
                      {projection.uniPricingMethod === 'full_time_flat_band' ? (
                        <>
                          <dd className="mt-1">
                            {formatUsd(projection.uniFullTimeSemesterUsd)} per full-time semester (verified)
                          </dd>
                          <dd className="text-xs text-zinc-500">{projection.uniTuitionLabel}</dd>
                          <dd className="text-xs text-zinc-500">
                            {projection.universitySemesters} full-time semesters ({projection.universityCreditsPerSemester}{' '}
                            cr/term) → {formatUsd(projection.uniCostUsd)}
                          </dd>
                        </>
                      ) : projection.uniPricingMethod === 'part_time_per_credit' ? (
                        <>
                          <dd className="mt-1">
                            {formatUsd(projection.uniPerCreditUsd)} per credit (verified)
                          </dd>
                          <dd className="text-xs text-zinc-500">{projection.uniTuitionLabel}</dd>
                          <dd className="text-xs text-zinc-500">
                            {projection.uniCredits} credits × rate
                            {projection.uniPartTimeFixedFeesPerSemesterUsd != null
                              ? ` + ${projection.universitySemesters} enrolled terms × ${formatUsd(projection.uniPartTimeFixedFeesPerSemesterUsd)} fixed fee`
                              : ''} → {formatUsd(projection.uniCostUsd)}
                          </dd>
                        </>
                      ) : projection.uniPricingMethod === 'annual' && projection.uniAnnualTuition ? (
                        <>
                          <dd className="mt-1">
                            {formatUsd(projection.uniAnnualTuition.amountUsd)} per academic year (verified)
                          </dd>
                          <dd className="text-xs text-zinc-500">{projection.uniTuitionLabel}</dd>
                          <dd className="text-xs text-zinc-500">
                            {uniYears} year{uniYears === 1 ? '' : 's'} × annual → {formatUsd(projection.uniCostUsd)}
                          </dd>
                        </>
                      ) : (
                        <dd className="mt-1 text-zinc-600">No verified billing row matches the credit assumptions.</dd>
                      )}
                      {typeof uni?.tuition_fees?.notes === 'string' ? (
                        <dd className="mt-2 text-xs text-zinc-500">{uni.tuition_fees.notes}</dd>
                      ) : null}
                    </div>
                    <div className="flex justify-between border-t border-zinc-200 pt-2 font-semibold dark:border-zinc-700">
                      <dt>{projection.costEstimateComplete ? 'Projected enrollment total' : 'Total (incomplete — missing verified component)'}</dt>
                      <dd>
                        {projection.totalCostUsd != null
                          ? formatUsd(projection.totalCostUsd)
                          : 'Incomplete — add verified tuition or adjust assumptions'}
                      </dd>
                    </div>
                  </dl>
                )}
                {chartData.length > 0 ? (
                  <div className="mt-4 h-52">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `$${v / 1000}k`} />
                        <Tooltip formatter={(v) => formatUsd(Number(v))} />
                        <Legend />
                        <Bar dataKey="amount" name="Estimated tuition" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="mt-4 text-sm text-zinc-500">
                    Chart appears when at least one verified BHCC or university tuition component is available.
                  </p>
                )}
              </Card>
            </div>
          </>
        )
      }}
    </DataGate>
  )
}