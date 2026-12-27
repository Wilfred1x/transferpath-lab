import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'

export function Privacy() {
  return (
    <>
      <PageHeader
        title="Privacy"
        description="TransferPath Lab runs entirely as a static site in your browser."
      />
      <Card>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-zinc-700 dark:text-zinc-300">
          <li>Academic profiles and dashboard exports are stored in browser localStorage only.</li>
          <li>No account system, analytics pixel, or server-side database is used in this deployment.</li>
          <li>Clear local data anytime from the Dashboard page.</li>
          <li>
            Questions:{' '}
            <a className="underline" href="mailto:wilfred.assolloh@bhcc.edu">
              wilfred.assolloh@bhcc.edu
            </a>
          </li>
        </ul>
      </Card>
    </>
  )
}