'use client'

import { useEffect, useRef, useState, useCallback, useMemo } from 'react'
import dynamic from 'next/dynamic'
import * as d3 from 'd3'
import { Info } from 'lucide-react'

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
  cluster?: string // assigned by server
  isBridge?: boolean
  isIsolated?: boolean
  x?: number
  y?: number
  fx?: number
  fy?: number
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
  paperId: string;
  onAnalyzeRequest?: (id: string, title: string) => void;
  onBatchAnalyze?: (ids: string[]) => void;
  onClusterData?: (nodes: any[], clusters: any) => void;
}

export function CitationGraph({ paperId, onAnalyzeRequest, onBatchAnalyze, onClusterData }: CitationGraphProps) {
  const [data, setData] = useState<GraphData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<GraphNode | null>(null)
  const [hoveredNode, setHoveredNode] = useState<string | null>(null)
  const [filter, setFilter] = useState<FilterType>('all')
  const [search, setSearch] = useState('')
  const [yearRange, setYearRange] = useState<[number, number]>([0, 0])
  const [hoveredLink, setHoveredLink] = useState<any>(null)
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 })
  const graphRef = useRef<any>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!containerRef.current) return
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setDimensions({
          width: entry.contentRect.width,
          height: entry.contentRect.height
        })
      }
    })
    resizeObserver.observe(containerRef.current)
    return () => resizeObserver.disconnect()
  }, [])

  useEffect(() => {
    setLoading(true)
    fetch(`/api/graph?paperId=${encodeURIComponent(paperId)}`)
      .then((r) => r.json())
      .then(async (d) => {
        if (d.error) throw new Error(d.error)
        
        // Initial data for year range
        if (d.nodes?.length > 0) {
          const years = d.nodes.map((n: any) => n.year).filter(Boolean)
          setYearRange([Math.min(...years), Math.max(...years)])
        }

        // Fetch clusters
        const clusterRes = await fetch('/api/cluster', {
          method: 'POST',
          body: JSON.stringify({ nodes: d.nodes, links: d.links }),
          headers: { 'Content-Type': 'application/json' }
        })
        const clustered = await clusterRes.json()
        
        if (onClusterData) onClusterData(clustered.nodes, clustered.clusters)
        
        // Final structural analysis
        const neighbors: Record<string, Set<string>> = {}
        clustered.links.forEach((l: any) => {
          const s = typeof l.source === 'object' ? l.source.id : l.source
          const t = typeof l.target === 'object' ? l.target.id : l.target
          if (!neighbors[s]) neighbors[s] = new Set()
          if (!neighbors[t]) neighbors[t] = new Set()
          neighbors[s].add(t)
          neighbors[t].add(s)
        })

        const analyzedNodes = clustered.nodes.map((n: any) => {
          const nb = Array.from(neighbors[n.id] || [])
          const neighborClusters = new Set(nb.map(id => clustered.nodes.find((node: any) => node.id === id)?.cluster).filter(Boolean))
          return {
            ...n,
            isBridge: neighborClusters.size > 1,
            isIsolated: nb.length <= 1
          }
        })

        setData({ ...d, ...clustered, nodes: analyzedNodes })
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [paperId])

  const filteredData = useMemo(() => {
    if (!data) return { nodes: [], links: [] }
    
    const nodes = data.nodes.filter(n => {
      const typePass = filter === 'all' || n.type === 'seed' || n.type === filter
      const yearPass = n.year >= yearRange[0] && n.year <= yearRange[1]
      const searchPass = !search || 
        n.title.toLowerCase().includes(search.toLowerCase()) ||
        n.authors.toLowerCase().includes(search.toLowerCase())
      return typePass && yearPass && searchPass
    })

    const nodeIds = new Set(nodes.map(n => n.id))
    const links = data.links.filter(l => {
      const s = typeof l.source === 'object' ? (l.source as any).id : l.source
      const t = typeof l.target === 'object' ? (l.target as any).id : l.target
      return nodeIds.has(s) && nodeIds.has(t)
    })

    return { nodes, links }
  }, [data, filter, search, yearRange])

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
    if (node.isIsolated) return '#4a4946' // desaturated for isolated nodes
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
        <p>Could not load graph: {error}</p>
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
      <div className="graph-canvas relative" ref={containerRef} style={{ height: '600px' }}>
        <ForceGraph2D
          ref={graphRef}
          graphData={positionedData}
          nodeColor={nodeColor}
          nodeVal={nodeVal}
          nodeLabel={(node: any) => `
            <div class="graph-tooltip">
              <div class="tooltip-title">${node.title}</div>
              <div class="tooltip-authors">${node.authors}</div>
              <div class="tooltip-meta">
                <span>${node.year}</span>
                <span>${node.citationCount} citations</span>
              </div>
            </div>
          `}
          linkLabel={(link: any) => `
            <div class="graph-tooltip">
              <div class="tooltip-link">
                ${(link.source as any).title} 
                <span class="text-amber mx-2">→</span> 
                ${(link.target as any).title}
              </div>
              <div class="tooltip-meta text-center opacity-70">
                ${link.type === 'cites' ? 'Cited reference' : 'Citing paper'}
              </div>
            </div>
          `}
          linkColor={linkColor}
          linkDirectionalArrowLength={3}
          linkDirectionalArrowRelPos={1}
          linkDirectionalParticles={(link: any) => (link === hoveredLink ? 4 : 1)}
          linkDirectionalParticleSpeed={0.005}
          linkDirectionalParticleWidth={1.5}
          linkDirectionalParticleColor={() => '#B87333'}
          onNodeClick={(node: any) => setSelected(node as GraphNode)}
          onNodeHover={(node: any) => setHoveredNode(node?.id ?? null)}
          onLinkHover={(link: any) => setHoveredLink(link)}
          nodeCanvasObjectMode={() => 'after'}
          nodeCanvasObject={paintLabel}
          onRenderFramePre={(ctx: CanvasRenderingContext2D, globalScale: number) => {
            // Draw Cluster Hulls
            if (data && filteredData.nodes.length > 0) {
              const groups: Record<string, [number, number][]> = {}
              filteredData.nodes.forEach(n => {
                if (n.cluster && n.x !== undefined && n.y !== undefined) {
                  if (!groups[n.cluster]) groups[n.cluster] = []
                  groups[n.cluster].push([n.x, n.y])
                }
              })

              ctx.save()
              Object.entries(groups).forEach(([clusterId, pts]) => {
                if (pts.length < 3) return
                const hull = d3.polygonHull(pts)
                if (!hull) return

                ctx.beginPath()
                ctx.moveTo(hull[0][0], hull[0][1])
                for (let i = 1; i < hull.length; i++) {
                  ctx.lineTo(hull[i][0], hull[i][1])
                }
                ctx.closePath()
                // Opportunity-based color
                const meta = (data as any).clusters?.[clusterId]
                const heat = meta?.heatValue ?? 0.5
                // Green (Frontier) -> Gold (Active) -> Gray (Stagnant)
                const hue = heat > 0.7 ? 150 : (heat > 0.4 ? 45 : 200)
                const chroma = Math.min(0.08, heat * 0.1)
                
                ctx.fillStyle = `oklch(0.55 ${chroma} ${hue} / 0.08)`
                ctx.strokeStyle = `oklch(0.55 ${chroma} ${hue} / 0.25)`
                ctx.lineWidth = 2 / globalScale
                ctx.fill()
                ctx.stroke()

                // Cluster Label
                if (meta?.label && hull.length > 0) {
                  const [cx, cy] = d3.polygonCentroid(hull)
                  ctx.save()
                  ctx.fillStyle = `oklch(0.7 0.05 ${hue})`
                  ctx.font = `italic bold ${12 / globalScale}px Inter, sans-serif`
                  ctx.textAlign = 'center'
                  ctx.fillText(meta.label.toUpperCase(), cx, cy - 10 / globalScale)
                  ctx.restore()
                }
              })
              ctx.restore()
            }

            // Draw Orbit Guides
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
          width={dimensions.width}
          height={dimensions.height}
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

      {/* Advanced Navigation UI */}
      <div className="graph-navigation mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="search-box relative">
          <input
            type="text"
            placeholder="Search papers or authors..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-bg2 border border-ink-faint rounded px-3 py-1.5 text-xs font-mono outline-none focus:border-amber transition-colors"
          />
          {search && <button onClick={() => setSearch('')} className="absolute right-2 top-1.5 opacity-50 hover:opacity-100">×</button>}
        </div>
        
        <div className="timeline-box flex items-center gap-3 bg-bg2 border border-ink-faint rounded px-3 py-1.5">
          <span className="text-[10px] font-mono opacity-50 uppercase shrink-0">Timeline</span>
          <input
            type="range"
            min={data.nodes.length > 0 ? Math.min(...data.nodes.map(n => n.year).filter(Boolean)) : 0}
            max={data.nodes.length > 0 ? Math.max(...data.nodes.map(n => n.year).filter(Boolean)) : 2026}
            value={yearRange[1]}
            onChange={(e) => setYearRange([yearRange[0], parseInt(e.target.value)])}
            className="flex-1 accent-amber h-1.5 bg-ink-faint rounded-lg cursor-pointer"
          />
          <span className="text-[10px] font-mono text-amber shrink-0">{yearRange[1]}</span>
        </div>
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
                onAnalyzeRequest?.(`https://www.semanticscholar.org/paper/${selected.id}`, selected.title)
              }}
            >
              Excavate this paper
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

      {/* Graph Limitations & Info */}
      <div className="mt-8 pt-6 border-t border-ink-faint/30">
        <div className="flex items-start gap-3">
          <div className="text-amber shrink-0 mt-0.5">
            <Info size={14} />
          </div>
          <div className="space-y-1">
            <h4 className="text-[10px] font-mono uppercase tracking-widest text-ink">Protocol Constraints</h4>
            <p className="text-[10px] font-sans text-ink-muted leading-relaxed">
              <strong>Horizon:</strong> Currently locked to 1-step citation depth to preserve rate-limit integrity. <br/>
              <strong>Nodes:</strong> Top-100 neighbor cap enforced. Isolated clusters may be trimmed for visual clarity. <br/>
              <strong>Dynamics:</strong> Temporal filter adjusts visibility but does not trigger new API excavations.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
