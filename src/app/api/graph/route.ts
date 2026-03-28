import { NextRequest, NextResponse } from 'next/server'

const SS_BASE = 'https://api.semanticscholar.org/graph/v1/paper'
const FIELDS = 'paperId,title,year,citationCount,authors,fieldsOfStudy'

async function ssGet(url: string) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'ResearchExcavator/1.0' },
    next: { revalidate: 3600 },
  })
  if (!res.ok) throw new Error(`Semantic Scholar error: ${res.status}`)
  return res.json()
}

export async function GET(req: NextRequest) {
  const paperId = req.nextUrl.searchParams.get('paperId')
  if (!paperId)
    return NextResponse.json({ error: 'Missing paperId' }, { status: 400 })

  try {
    const [seed, refs, cits] = await Promise.all([
      ssGet(`${SS_BASE}/${paperId}?fields=${FIELDS}`),
      ssGet(`${SS_BASE}/${paperId}/references?fields=${FIELDS}&limit=50`),
      ssGet(`${SS_BASE}/${paperId}/citations?fields=${FIELDS}&limit=40`),
    ])

    const nodesMap = new Map<string, object>()
    const links: object[] = []

    const addNode = (paper: any, type: 'seed' | 'reference' | 'citation') => {
      if (!paper?.paperId || nodesMap.has(paper.paperId)) return
      nodesMap.set(paper.paperId, {
        id: paper.paperId,
        title: paper.title || 'Unknown',
        year: paper.year,
        citationCount: paper.citationCount || 0,
        authors: paper.authors?.slice(0, 2).map((a: any) => a.name).join(', ') || '',
        fields: paper.fieldsOfStudy?.join(', ') || '',
        type,
      })
    }

    addNode(seed, 'seed')

    for (const r of refs.data || []) {
      const p = r.citedPaper
      if (!p?.paperId) continue
      addNode(p, 'reference')
      links.push({ source: paperId, target: p.paperId, type: 'cites' })
    }

    for (const c of cits.data || []) {
      const p = c.citingPaper
      if (!p?.paperId) continue
      addNode(p, 'citation')
      links.push({ source: p.paperId, target: paperId, type: 'cited-by' })
    }

    return NextResponse.json({
      nodes: Array.from(nodesMap.values()),
      links,
      stats: {
        totalNodes: nodesMap.size,
        references: (refs.data || []).length,
        citations: (cits.data || []).length,
      },
    })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
