import { DataGate } from '../components/DataGate'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { DATA_PATHS } from '../lib/paths'

export function DataSources() {
  return (
    <DataGate>
      {(data) => (
        <>
          <PageHeader
            title="Data Sources"
            description="Static JSON copied from the repository data/ folder. Retrieval date 2026-12-27 on provenance fields."
          />
          <Card title="Bundled files">
            <ul className="list-disc pl-5 text-sm">
              {Object.entries(DATA_PATHS).map(([k, v]) => (
                <li key={k}>
                  <code>{v}</code>
                </li>
              ))}
            </ul>
          </Card>
          <Card title="Catalog notice" className="mt-4">
            <p className="text-sm">{data.catalogNotice}</p>
          </Card>
          <Card title="Sample provenance" className="mt-4">
            <pre className="overflow-x-auto text-xs">{JSON.stringify(data.courses[0]?.provenance, null, 2)}</pre>
          </Card>
        </>
      )}
    </DataGate>
  )
}