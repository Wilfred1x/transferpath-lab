import { useState } from 'react'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { downloadBlob } from '../lib/download'
import { buildCorrectionReportJson } from '../lib/advisorReport'

const CONTACT = 'wilfred.assolloh@bhcc.edu'

export function Feedback() {
  const [recordType, setRecordType] = useState('equivalency')
  const [recordId, setRecordId] = useState('')
  const [note, setNote] = useState('')
  const [suggestedFix, setSuggestedFix] = useState('')

  const mailtoHref = `mailto:${CONTACT}?subject=${encodeURIComponent(
    'TransferPath Lab data correction',
  )}&body=${encodeURIComponent(
    `Record type: ${recordType}\nRecord id: ${recordId}\n\nNote:\n${note}\n\nSuggested fix:\n${suggestedFix}\n\n(No data was transmitted automatically from the app.)`,
  )}`

  return (
    <>
      <PageHeader
        title="Feedback & Corrections"
        description="Report data issues using your email client or a downloadable JSON correction report. This app has no backend submission endpoint."
      />
      <Card title="Email correction">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Fill in the fields below, then use Open in email to draft a message to{' '}
          <a className="underline" href={`mailto:${CONTACT}`}>
            {CONTACT}
          </a>
          . Nothing is sent automatically.
        </p>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <label className="text-sm">
            Record type
            <select
              className="mt-1 w-full rounded border px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950"
              value={recordType}
              onChange={(e) => setRecordType(e.target.value)}
            >
              <option value="equivalency">Equivalency</option>
              <option value="course">Course catalog</option>
              <option value="institution">Institution / tuition</option>
              <option value="pathway">Pathway</option>
              <option value="other">Other</option>
            </select>
          </label>
          <label className="text-sm">
            Record id (from JSON export)
            <input
              className="mt-1 w-full rounded border px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950"
              value={recordId}
              onChange={(e) => setRecordId(e.target.value)}
            />
          </label>
          <label className="text-sm md:col-span-2">
            What looks wrong?
            <textarea
              className="mt-1 w-full rounded border px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
          <label className="text-sm md:col-span-2">
            Official source you consulted (URL)
            <input
              className="mt-1 w-full rounded border px-2 py-1 dark:border-zinc-600 dark:bg-zinc-950"
              value={suggestedFix}
              onChange={(e) => setSuggestedFix(e.target.value)}
            />
          </label>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <a
            href={mailtoHref}
            className="rounded-lg bg-teal-700 px-4 py-2 text-sm text-white"
          >
            Open in email client
          </a>
          <button
            type="button"
            className="rounded-lg border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-600"
            onClick={() =>
              downloadBlob(
                'correction-report.json',
                buildCorrectionReportJson({
                  reporterNote: note,
                  recordType,
                  recordId,
                  suggestedFix,
                  sourcesConsulted: suggestedFix ? [suggestedFix] : [],
                }),
              )
            }
          >
            Download JSON correction report
          </button>
        </div>
      </Card>
    </>
  )
}