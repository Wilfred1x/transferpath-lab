import { useEffect, useRef, useState, type MutableRefObject, type RefObject } from 'react'
import cytoscape, { type Core } from 'cytoscape'
import { DataGate } from '../components/DataGate'
import { PageHeader } from '../components/PageHeader'
import { Card } from '../components/Card'
import { detectPrerequisiteCycles, toCytoscapeElements, topologicalOrder } from '../engine/prerequisiteGraph'

export function PrerequisiteExplorer() {
  const containerRef = useRef<HTMLDivElement>(null)
  const cyRef = useRef<Core | null>(null)
  const [selected, setSelected] = useState<string | null>(null)

  return (
    <DataGate>
      {(data) => {
        const cycles = detectPrerequisiteCycles(data.courses)
        const order = topologicalOrder(data.courses)

        return (
          <PrereqGraphView
            courses={data.courses}
            cycles={cycles}
            order={order}
            containerRef={containerRef}
            cyRef={cyRef}
            selected={selected}
            setSelected={setSelected}
          />
        )
      }}
    </DataGate>
  )
}

function PrereqGraphView({
  courses,
  cycles,
  order,
  containerRef,
  cyRef,
  selected,
  setSelected,
}: {
  courses: import('../types/data').Course[]
  cycles: string[]
  order: string[] | null
  containerRef: RefObject<HTMLDivElement | null>
  cyRef: MutableRefObject<Core | null>
  selected: string | null
  setSelected: (id: string | null) => void
}) {
  useEffect(() => {
    if (!containerRef.current) return
    const highlight = selected ? new Set([selected]) : undefined
    const elements = toCytoscapeElements(courses, highlight)
    if (cyRef.current) {
      cyRef.current.destroy()
    }
    const cy = cytoscape({
      container: containerRef.current,
      elements,
      style: [
        {
          selector: 'node',
          style: {
            label: 'data(label)',
            'text-valign': 'center',
            'text-halign': 'center',
            'font-size': '8px',
            'text-wrap': 'wrap',
            'text-max-width': '80px',
            width: '56px',
            height: '56px',
            'background-color': '#0f766e',
            color: '#fff',
          },
        },
        {
          selector: 'node.highlight',
          style: { 'background-color': '#f59e0b', 'border-width': '2px', 'border-color': '#fff' },
        },
        {
          selector: 'edge',
          style: {
            width: '2px',
            'line-color': '#94a3b8',
            'target-arrow-color': '#94a3b8',
            'target-arrow-shape': 'triangle',
            'curve-style': 'bezier',
          },
        },
      ],
      layout: { name: 'breadthfirst', directed: true, padding: 30 },
    })
    cy.on('tap', 'node', (evt) => {
      setSelected(evt.target.id())
    })
    cyRef.current = cy
    return () => {
      cy.destroy()
      cyRef.current = null
    }
  }, [courses, selected, containerRef, cyRef, setSelected])

  return (
    <>
      <PageHeader
        title="Prerequisite Explorer"
        description="Directed graph of prerequisite edges from the BHCC catalog JSON. Edges imply prerequisite must be completed before the dependent course."
      />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Graph" className="lg:col-span-2">
          <div ref={containerRef} className="h-[480px] w-full rounded-lg border border-zinc-200 bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950" />
        </Card>
        <div className="space-y-4">
          <Card title="Validation">
            {cycles.length ? (
              <ul className="text-sm text-red-700 dark:text-red-400">
                {cycles.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-teal-700 dark:text-teal-400">No cycles detected</p>
            )}
          </Card>
          <Card title="Topological order">
            {order ? (
              <ol className="max-h-64 list-decimal pl-5 text-xs">
                {order.map((id) => (
                  <li key={id}>{id}</li>
                ))}
              </ol>
            ) : (
              <p className="text-sm">Unavailable (cycle).</p>
            )}
          </Card>
        </div>
      </div>
    </>
  )
}