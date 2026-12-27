import { Link } from 'react-router-dom'
import { DataGate } from '../components/DataGate'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'

export function Home() {
  return (
    <DataGate>
      {(data) => (
        <>
          <PageHeader
            title="TransferPath Lab"
            description="Client-side transfer planning for Massachusetts community college students using provenance-tagged public data. All processing stays in your browser."
          />
          <div className="grid gap-4 md:grid-cols-3">
            <Card title="Dataset snapshot">
              <ul className="space-y-1 text-sm">
                <li>{data.institutions.length} institutions</li>
                <li>{data.courses.length} BHCC course rows</li>
                <li>{data.equivalencies.length} MassTransfer equivalency rows</li>
                <li>{data.pathways.length} documented pathways</li>
              </ul>
            </Card>
            <Card title="Quick links">
              <ul className="space-y-2 text-sm">
                <li>
                  <Link className="text-teal-700 underline dark:text-teal-400" to="/getting-started">
                    Load a synthetic demo profile
                  </Link>
                </li>
                <li>
                  <Link className="text-teal-700 underline dark:text-teal-400" to="/degree-audit">
                    Run an unofficial degree audit
                  </Link>
                </li>
                <li>
                  <Link className="text-teal-700 underline dark:text-teal-400" to="/prerequisites">
                    Explore prerequisite graphs
                  </Link>
                </li>
              </ul>
            </Card>
            <Card title="Engines">
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Prerequisite graphs, scheduling, equivalency lookup, unofficial audits, and tuition projections run locally
                in TypeScript engines mirrored against Python reference implementations.
              </p>
            </Card>
          </div>
        </>
      )}
    </DataGate>
  )
}