import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'

export function About() {
  return (
    <>
      <PageHeader
        title="About"
        description="TransferPath Lab — Massachusetts community college transfer decision-support research scaffold."
      />
      <Card>
        <p className="text-sm leading-6 text-zinc-700 dark:text-zinc-300">
          TransferPath Lab is an unofficial educational tool developed by Wilfred Assolloh at Bunker Hill Community
          College to explore transfer pathway data, scheduling, and cost modeling using public sources.
        </p>
        <p className="mt-4 text-sm leading-6 text-zinc-700 dark:text-zinc-300">
          Portions of the documentation and implementation workflows for this project were drafted with assistance from
          generative AI tools and were reviewed by the author before publication.
        </p>
        <p className="mt-4 text-sm">
          Contact:{' '}
          <a href="mailto:wilfred.assolloh@bhcc.edu" className="underline">
            wilfred.assolloh@bhcc.edu
          </a>
        </p>
      </Card>
    </>
  )
}