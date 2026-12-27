import { useEffect, useState } from 'react'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { pubUrl } from '../lib/paths'

const PDFS = [
  'executive_research_brief.pdf',
  'main_working_paper.pdf',
  'technical_appendix.pdf',
  'academic_research_poster.pdf',
  'algorithm_benchmark_report.pdf',
  'proposed_empirical_study_protocol.pdf',
]

export function Publications() {
  const [manifest, setManifest] = useState<Array<{ file: string; sha256: string }>>([])

  useEffect(() => {
    fetch(pubUrl('manifest.json'))
      .then((r) => (r.ok ? r.json() : []))
      .then(setManifest)
      .catch(() => setManifest([]))
  }, [])

  return (
    <>
      <PageHeader
        title="Publications"
        description="Preliminary, unpublished research PDFs generated from repository outputs. Author: Wilfred Assolloh, BHCC."
      />
      <Card title="Downloads">
        <ul className="list-disc pl-5 text-sm">
          {PDFS.map((name) => {
            const hash = manifest.find((m) => m.file === name)?.sha256
            return (
              <li key={name} className="mb-2">
                <a className="text-teal-700 underline dark:text-teal-400" href={pubUrl(name)}>
                  {name}
                </a>
                {name.endsWith('.pdf') && (
                  <a className="ml-2 text-xs underline" href={pubUrl(name.replace('.pdf', '.md'))}>
                    (.md)
                  </a>
                )}
                {hash ? <span className="ml-2 block font-mono text-[10px] text-zinc-500">sha256:{hash.slice(0, 16)}…</span> : null}
              </li>
            )
          })}
        </ul>
      </Card>
    </>
  )
}