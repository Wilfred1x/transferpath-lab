import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'

export function Methodology() {
  return (
    <>
      <PageHeader
        title="Methodology"
        description="How TransferPath Lab models prerequisites, audits, economics, and benchmarks — unofficial and advisor-confirmable."
      />
      <Card title="Data">
        <p className="text-sm">
          Institutional records are acquired from public pages (BHCC, MassTransfer, UMass, private transfer URLs) with
          provenance metadata and validation via <code>scripts/validate_data.py</code>. No course equivalency is inferred
          for private institutions without documentation.
        </p>
      </Card>
      <Card title="Computation" className="mt-4">
        <ul className="list-disc pl-5 text-sm">
          <li>Prerequisite DAG construction and cycle detection (`engine/prerequisite_graph.py`)</li>
          <li>Unofficial pathway degree audit (`engine/degree_audit.py`)</li>
          <li>Baseline greedy scheduler and SciPy MILP optimizer (`engine/scheduler.py`, `engine/optimizer.py`)</li>
          <li>Tuition projections from published per-credit fields (`engine/economic_model.py`)</li>
          <li>Reproducible synthetic benchmarks (`engine/benchmarking.py`)</li>
        </ul>
        <p className="mt-2 text-sm">Browser engines mirror Python logic on the same JSON bundles.</p>
      </Card>
      <Card title="Replication" className="mt-4">
        <p className="text-sm">
          See repository <code>docs/REPLICATION_GUIDE.md</code> and executed notebooks under <code>research/notebooks/</code>.
        </p>
      </Card>
    </>
  )
}