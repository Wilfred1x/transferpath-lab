import { Link } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { PRIMARY_WORKSPACES } from '../lib/workspaces'

export function NotFound() {
  return (
    <>
      <PageHeader
        title="Page not found"
        description="This link does not match a workspace in TransferPath Lab. Use the routes below to recover."
      />
      <Card title="Return to a workspace">
        <ul className="grid gap-2 sm:grid-cols-2">
          <li>
            <Link className="tpl-btn-primary inline-flex w-full justify-center" to="/">
              Overview (home)
            </Link>
          </li>
          {PRIMARY_WORKSPACES.map((ws) => (
            <li key={ws.id}>
              <Link className="tpl-btn-secondary inline-flex w-full justify-center" to={ws.entry}>
                {ws.label}
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm tpl-muted">
          If you followed an old bookmark, the route may have changed in v1.3.0. Overview is the default landing page at{' '}
          <code className="text-xs">#/</code>.
        </p>
      </Card>
    </>
  )
}