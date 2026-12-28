import { Link } from 'react-router-dom'
import { Card } from './Card'

export function ProfileOnboardingCTA({ title = 'Get started' }: { title?: string }) {
  return (
    <Card title={title} className="mb-4 max-w-xl">
      <p className="mb-3 text-sm tpl-muted">
        Create a personal academic profile stored only in this browser, or explore a synthetic demo student without using
        your own record.
      </p>
      <div className="flex flex-wrap gap-3">
        <Link to="/onboarding" className="tpl-btn-primary inline-flex">
          Create Profile
        </Link>
        <Link to="/getting-started" className="tpl-btn-secondary inline-flex">
          Explore a Demo
        </Link>
        <Link to="/profile" className="tpl-btn-secondary inline-flex">
          Academic Profile
        </Link>
      </div>
    </Card>
  )
}