import { Link, useNavigate } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { useProfile } from '../context/ProfileContext'

export function GettingStarted() {
  const navigate = useNavigate()
  const { demoProfiles, loadSyntheticDemo, activeProfile } = useProfile()

  return (
    <>
      <PageHeader
        title="Getting Started"
        description="Explore fictional, synthetic demo students. Demo profiles are clearly labeled and never assigned as your personal record unless you import one explicitly."
      />
      <div className="grid gap-4 md:grid-cols-2">
        {demoProfiles.map((demo) => (
          <Card key={demo.id} title={demo.label}>
            <p className="text-sm font-medium">{demo.name}</p>
            <p className="mt-1 text-xs uppercase tracking-wide text-amber-700 dark:text-amber-400">Synthetic data</p>
            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{demo.notes}</p>
            <p className="mt-2 text-sm">
              Completed: {demo.completedCourseIds.length} courses
              {demo.pathwayId ? ` · Pathway selected` : ''}
            </p>
            <button
              type="button"
              className="mt-3 rounded-lg bg-teal-700 px-3 py-2 text-sm text-white hover:bg-teal-800 dark:bg-teal-600"
              onClick={() => {
                if (loadSyntheticDemo(demo.id)) navigate('/dashboard')
              }}
            >
              Explore this demo (synthetic)
            </button>
          </Card>
        ))}
      </div>
      <p className="mt-6 text-sm">
        Active profile: {activeProfile ? activeProfile.label : 'none'}. Continue to{' '}
        <Link className="underline" to="/dashboard">
          Dashboard
        </Link>{' '}
        or{' '}
        <Link className="underline" to="/profile">
          Academic Profile
        </Link>
        .
      </p>
    </>
  )
}