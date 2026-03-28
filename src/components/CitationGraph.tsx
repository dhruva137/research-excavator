'use client'

import { useEffect, useRef, useState, useCallback, useMemo } from 'react'
import dynamic from 'next/dynamic'
import * as d3 from 'd3'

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

const DOMAIN_PALETTE = [
  '#4f98a3', '#5591c7', '#e8af34', '#6daa45',
  '#a86fdf', '#dd6974', '#fdab43', '#4f98a3',
]

const NODE_COLORS = {
  seed: '#4f98a3',
  reference: '#5591c7',
  citation: '#e8af34',
}

type FilterType = 'all' | 'reference' | 'citation'

interface CitationGraphProps {
  paperId: string
  onAnalyzeRequest?: (paperId: string, title: string) => void
}

export function CitationGraph({ paperId, onAnalyzeRequest }: CitationGraphProps) {
  const [data, setData] = useState<GraphData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<GraphNode | null>(null)
  const [hoveredNode, setHoveredNode] = useState<string | null>(null)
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
    if (node.type === 'seed') return 28 // fixed large size, not log-scaled
    const scaled = Math.log2(Math.max(node.citationCount, 1) + 1) * 2
    return Math.min(scaled + 2, 18) // hard cap at 18
  }, [])

  useEffect(() => {
    if (!graphRef.current || !data) return
    const fg = graphRef.current
    // Spread nodes out aggressively
    fg.d3Force('charge').strength(-280).distanceMax(400)
    fg.d3Force('link').distance(90).strength(0.4)
    // Prevent node overlap
    fg.d3Force('collision', (d3 as any).forceCollide((node: any) =>
      Math.sqrt(nodeVal(node)) * 2 + 10
    ))
    fg.d3ReheatSimulation()
  }, [data, filter, nodeVal])

  const positionedData = useMemo(() => {
    const nodes = filteredData.nodes.map((node: GraphNode, i: number) => {
      if (node.type === 'seed') return { ...node, x: 0, y: 0, fx: 0, fy: 0 }
      
      const typeNodes = filteredData.nodes.filter((n: GraphNode) => n.type === node.type)
      const idx = typeNodes.findIndex((n: GraphNode) => n.id === node.id)
      const total = typeNodes.length
      const angle = (idx / total) * 2 * Math.PI
      const radius = node.type === 'reference' ? 160 : 280
      
      return {
        ...node,
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius,
      }
    })
    return { nodes, links: filteredData.links }
  }, [filteredData])

  const domainColorMap = useMemo(() => {
    const map = new Map<string, string>()
    const domains = new Set<string>()
    data?.nodes.forEach((n: GraphNode) => {
      if (n.fields) n.fields.split(',').forEach(f => domains.add(f.trim()))
    })
    Array.from(domains).forEach((domain, i) => {
      map.set(domain, DOMAIN_PALETTE[i % DOMAIN_PALETTE.length])
    })
    return map
  }, [data])

  const nodeColor = useCallback((node: any) => {
    if (node.type === 'seed') return '#4f98a3'
    const firstDomain = node.fields?.split(',')[0]?.trim()
    return firstDomain ? (domainColorMap.get(firstDomain) ?? '#7a7974') : '#7a7974'
  }, [domainColorMap])

  const currentYear = new Date().getFullYear()

  const linkColor = useCallback((link: any) => {
    const targetNode = typeof link.target === 'object' ? link.target : null
    const year = targetNode?.year || currentYear - 5
    const age = Math.min(currentYear - year, 20) // cap at 20 years
    const opacity = Math.max(0.05, 0.35 - age * 0.015)
    return `rgba(150,150,150,${opacity})`
  }, [currentYear])

  const paintLabel = useCallback(
    (node: any, ctx: CanvasRenderingContext2D, globalScale: number) => {
      const isHovered = node.id === hoveredNode
      const isSeed = node.type === 'seed'
      if (!isSeed && !isHovered && globalScale < 2.5) return

      const label = (node.title || '').slice(0, 30) + ((node.title?.length || 0) > 30 ? '…' : '')
      const fontSize = isSeed ? 13 / globalScale : 11 / globalScale
      const clampedSize = Math.max(fontSize, 7)
      ctx.font = `${clampedSize}px Inter, sans-serif`

      // Background pill for readability
      const textWidth = ctx.measureText(label).width
      const padding = 3 / globalScale
      ctx.fillStyle = 'rgba(23, 22, 20, 0.82)'
      ctx.beginPath()
      ctx.roundRect(
        (node.x ?? 0) - textWidth / 2 - padding,
        (node.y ?? 0) + Math.sqrt(nodeVal(node)) + 2 / globalScale,
        textWidth + padding * 2,
        clampedSize + padding * 2,
        2 / globalScale
      )
      ctx.fill()

      ctx.fillStyle = isSeed ? '#ffffff' : '#cdccca'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'top'
      ctx.fillText(
        label,
        node.x ?? 0,
        (node.y ?? 0) + Math.sqrt(nodeVal(node)) + 2 / globalScale + padding
      )
    },
    [hoveredNode, nodeVal]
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
      </div>
      
      {/* Domain Legend */}
      {data && domainColorMap.size > 0 && (
        <div className="graph-legend" style={{ marginTop: '0.5rem' }}>
          {Array.from(domainColorMap.entries()).slice(0, 6).map(([domain, color]) => (
            <span key={domain} className="legend-item">
              <span className="legend-dot" style={{ background: color }} />
              {domain.slice(0, 22)}
            </span>
          ))}
        </div>
      )}

      {/* Graph */}
      <div className="graph-canvas">
        <ForceGraph2D
          ref={graphRef}
          graphData={positionedData}
          nodeColor={nodeColor}
          nodeVal={nodeVal}
          nodeLabel={() => ''}
          linkColor={linkColor}
          linkDirectionalArrowLength={3}
          linkDirectionalArrowRelPos={1}
          linkDirectionalParticles={0}
          onNodeClick={(node: any) => setSelected(node as GraphNode)}
          onNodeHover={(node: any) => setHoveredNode(node?.id ?? null)}
          nodeCanvasObjectMode={() => 'after'}
          nodeCanvasObject={paintLabel}
          onRenderFramePre={(ctx: CanvasRenderingContext2D, globalScale: number) => {
            ctx.save()
            ctx.strokeStyle = 'rgba(79, 152, 163, 0.06)'
            ctx.lineWidth = 1 / globalScale
            ;[160, 280].forEach(r => {
              ctx.beginPath()
              ctx.arc(0, 0, r, 0, 2 * Math.PI)
              ctx.stroke()
            })
            // Orbit labels
            ctx.fillStyle = 'rgba(79, 152, 163, 0.18)'
            ctx.font = `${10 / globalScale}px Inter, sans-serif`
            ctx.textAlign = 'left'
            ctx.fillText('references', 162, -4)
            ctx.fillText('citing papers', 282, -4)
            ctx.restore()
          }}
          backgroundColor="transparent"
          width={760}
          height={520}
          d3AlphaDecay={0.015}
          d3VelocityDecay={0.25}
          cooldownTicks={300}
          onEngineStop={() => {
            const seed = positionedData.nodes.find((n: any) => n.type === 'seed')
            if (seed) { (seed as any).fx = undefined; (seed as any).fy = undefined }
            graphRef.current?.zoomToFit(600, 50)
          }}
          enableNodeDrag={true}
          enableZoomInteraction={true}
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

          {selected.type !== 'seed' && (
            <button
              className="analyze-node-btn mt-3"
              onClick={() => {
                onAnalyzeRequest?.(selected.id, selected.title)
              }}
            >
              ⛏ Excavate this paper
            </button>
          )}

          <a
            href={`https://www.semanticscholar.org/paper/${selected.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="node-link mt-2 inline-block"
          >
            View on Semantic Scholar →
          </a>
        </div>
      )}
    </div>
  )
}
