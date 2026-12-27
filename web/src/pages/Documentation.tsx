import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { NavLink } from 'react-router-dom'

const DOC_LINKS = [
  { label: 'Architecture', path: 'https://github.com/Wilfred1x/transferpath-lab/blob/main/docs/ARCHITECTURE.md' },
  { label: 'Methodology (repo)', path: 'https://github.com/Wilfred1x/transferpath-lab/blob/main/docs/METHODOLOGY.md' },
  { label: 'Data provenance', path: 'https://github.com/Wilfred1x/transferpath-lab/blob/main/docs/DATA_PROVENANCE.md' },
  { label: 'Replication guide', path: 'https://github.com/Wilfred1x/transferpath-lab/blob/main/docs/REPLICATION_GUIDE.md' },
  { label: 'Limitations', path: 'https://github.com/Wilfred1x/transferpath-lab/blob/main/docs/LIMITATIONS.md' },
  { label: 'Privacy', path: 'https://github.com/Wilfred1x/transferpath-lab/blob/main/docs/PRIVACY.md' },
  { label: 'Research ethics', path: 'https://github.com/Wilfred1x/transferpath-lab/blob/main/docs/RESEARCH_ETHICS.md' },
  { label: 'AI disclosure', path: 'https://github.com/Wilfred1x/transferpath-lab/blob/main/docs/AI_DISCLOSURE.md' },
  { label: 'Author contributions', path: 'https://github.com/Wilfred1x/transferpath-lab/blob/main/docs/AUTHOR_CONTRIBUTIONS.md' },
  { label: 'Mastery guide (49 sections)', path: 'https://github.com/Wilfred1x/transferpath-lab/blob/main/docs/MASTERY_GUIDE.md' },
]

export function Documentation() {
  return (
    <>
      <PageHeader title="Documentation" description="Repository documentation and learning guide." />
      <Card title="In-app pages">
        <ul className="list-disc pl-5 text-sm">
          <li>
            <NavLink className="text-teal-700 underline" to="/methodology">
              Methodology summary
            </NavLink>
          </li>
          <li>
            <NavLink className="text-teal-700 underline" to="/publications">
              Publications downloads
            </NavLink>
          </li>
          <li>
            <NavLink className="text-teal-700 underline" to="/research-lab">
              Research Lab (benchmark JSON)
            </NavLink>
          </li>
        </ul>
      </Card>
      <Card title="GitHub docs" className="mt-4">
        <ul className="list-disc pl-5 text-sm">
          {DOC_LINKS.map((d) => (
            <li key={d.path}>
              <a href={d.path} target="_blank" rel="noreferrer" className="text-teal-700 underline dark:text-teal-400">
                {d.label}
              </a>
            </li>
          ))}
        </ul>
      </Card>
    </>
  )
}