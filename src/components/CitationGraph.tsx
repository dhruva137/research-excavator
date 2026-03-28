'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import dynamic from 'next/dynamic'

const ForceGraph2D = dynamic(() => import('react-force-graph-2d'), {
  ssr: false,
  loading: () => (
    <div className="graph-skeleton">
      <div className="graph-pulse" />
      <p style={{ color: '#7a7974', marginTop: '1rem' }}>Building citation graph…</p>
    </div>
  ),
})

interface GraphNode {
  id: string
  title: string
  year: number
  citationCount: number
  authors: string
  fields: string
  type: 'seed' | 'reference' | 'citation'
  x?: number
  y?: number
}

interface GraphLink {
  source: string | GraphNode
  target: string | GraphNode
  type: string
}

interface GraphData {
  nodes: GraphNode[]
  links: GraphLink[]
  stats: { totalNodes: number; references: number; citations: number }
}

const NODE_COLORS = {
  seed: '#4f98a3',
  reference: '#5591c7',
  citation: '#e8af34',
}

type FilterType = 'all' | 'reference' | 'citation'

export function CitationGraph({ paperId }: { paperId: string }) {
  const [data, setData] = useState<GraphData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<GraphNode | null>(null)
  const [filter, setFilter] = useState<FilterType>('all')
  const graphRef = useRef<any>(null)

  useEffect(() => {
    setLoading(true)
    fetch(`/api/graph?paperId=${encodeURIComponent(paperId)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.error) throw new Error(d.error)
        setData(d)
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [paperId])

  const filteredData = data
    ? {
        nodes:
          filter === 'all'
            ? data.nodes
            : data.nodes.filter((n) => n.type === 'seed' || n.type === filter),
        links:
          filter === 'all'
            ? data.links
            : data.links.filter((l) => {
                const t = filter === 'reference' ? 'cites' : 'cited-by'
                return l.type === t
              }),
      }
    : { nodes: [], links: [] }

  const nodeVal = useCallback((node: any) => {
    const base = Math.log2(Math.max(node.citationCount, 1) + 2) * 2
    return node.type === 'seed' ? base + 12 : base + 2
  }, [])

  const nodeColor = useCallback(
    (node: any) => NODE_COLORS[node.type as keyof typeof NODE_COLORS] || '#7a7974',
    []
  )

  const paintLabel = useCallback(
    (node: any, ctx: CanvasRenderingContext2D, globalScale: number) => {
      if (node.type !== 'seed' && globalScale < 1.4) return
      const label = (node.title || '').slice(0, 26) + ((node.title?.length || 0) > 26 ? '…' : '')
      const fontSize = Math.max(11 / globalScale, 7)
      ctx.font = `${fontSize}px Inter, sans-serif`
      ctx.fillStyle = node.type === 'seed' ? '#ffffff' : '#bab9b4'
      ctx.textAlign = 'center'
      ctx.fillText(label, node.x ?? 0, (node.y ?? 0) + Math.sqrt(nodeVal(node)) * 1.6 + fontSize)
    },
    [nodeVal]
  )

  if (loading)
    return (
      <div className="graph-skeleton">
        <div className="graph-pulse" />
        <p style={{ color: '#7a7974', marginTop: '1rem' }}>Fetching citation graph…</p>
      </div>
    )

  if (error)
    return (
      <div className="graph-error">
        <p>⚠ Could not load graph: {error}</p>
      </div>
    )

  if (!data) return null

  return (
    <div className="citation-graph">
      {/* Stats */}
      <div className="graph-stats">
        <span><strong>{data.stats.totalNodes}</strong> papers</span>
        <span><strong>{data.stats.references}</strong> references</span>
        <span><strong>{data.stats.citations}</strong> citing papers</span>
      </div>

      {/* Filters */}
      <div className="graph-filters">
        {(['all', 'reference', 'citation'] as FilterType[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`filter-pill${filter === f ? ' active' : ''}`}
          >
            {f === 'all' ? 'All' : f === 'reference' ? 'References' : 'Citing Papers'}
          </button>
        ))}
      </div>

      {/* Legend */}
      <div className="graph-legend">
        {Object.entries(NODE_COLORS).map(([type, color]) => (
          <span key={type} className="legend-item">
            <span className="legend-dot" style={{ background: color }} />
            {type === 'seed' ? 'Seed Paper' : type === 'reference' ? 'References' : 'Citing'}
          </span>
        ))}
        <span className="legend-item" style={{ color: '#7a7974' }}>Node size = citations</span>
      </div>

      {/* Graph */}
      <div className="graph-canvas">
        <ForceGraph2D
          ref={graphRef}
          graphData={filteredData}
          nodeColor={nodeColor}
          nodeVal={nodeVal}
          nodeLabel={(node: any) =>
            `${node.title}\n${node.authors} · ${node.year || '?'} · ${node.citationCount?.toLocaleString()} citations`
          }
          linkColor={() => 'rgba(150,150,150,0.18)'}
          linkDirectionalArrowLength={4}
          linkDirectionalArrowRelPos={1}
          linkDirectionalParticles={1}
          linkDirectionalParticleSpeed={0.004}
          onNodeClick={(node: any) => setSelected(node as GraphNode)}
          nodeCanvasObjectMode={() => 'after'}
          nodeCanvasObject={paintLabel}
          backgroundColor="transparent"
          width={760}
          height={500}
          cooldownTicks={150}
          onEngineStop={() => graphRef.current?.zoomToFit(400, 40)}
        />
      </div>

      {/* Selected node panel */}
      {selected && (
        <div className="node-detail">
          <button className="node-close" onClick={() => setSelected(null)}>×</button>
          <span className={`node-badge type-${selected.type}`}>{selected.type}</span>
          <h3 className="node-title">{selected.title}</h3>
          <p className="node-authors">{selected.authors}</p>
          <div className="node-chips">
            <span>{selected.year || '—'}</span>
            <span>{selected.citationCount?.toLocaleString()} citations</span>
            {selected.fields && <span>{selected.fields}</span>}
          </div>
          <a
            href={`https://www.semanticscholar.org/paper/${selected.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="node-link"
          >
            View on Semantic Scholar →
          </a>
        </div>
      )}
    </div>
  )
}
