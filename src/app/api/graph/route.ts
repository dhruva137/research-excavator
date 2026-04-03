import { NextRequest, NextResponse } from 'next/server'
import { withCache } from '@/lib/cache'

const SS_BASE = 'https://api.semanticscholar.org/graph/v1/paper'
const SS_FIELDS = 'paperId,title,year,citationCount,authors,fieldsOfStudy,externalIds'
const OA_BASE = 'https://api.openalex.org/works'

async function ssGet(url: string) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'ResearchExcavator/1.0' },
    next: { revalidate: 3600 },
  })
  if (!res.ok) throw new Error(`Semantic Scholar error: ${res.status}`)
  return res.json()
}

async function oaGet(query: string) {
  const url = `${OA_BASE}?filter=${query}&mailto=hello@example.com`
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
  if (!res.ok) return null
  return res.json()
}

export async function GET(req: NextRequest) {
  const paperId = req.nextUrl.searchParams.get('paperId')
  if (!paperId)
    return NextResponse.json({ error: 'Missing paperId' }, { status: 400 })

  try {
    const data = await withCache(`graph:${paperId}`, async () => {
      const [seed, refs, cits] = await Promise.all([
        ssGet(`${SS_BASE}/${paperId}?fields=${SS_FIELDS}`),
        ssGet(`${SS_BASE}/${paperId}/references?fields=${SS_FIELDS}&limit=50`),
        ssGet(`${SS_BASE}/${paperId}/citations?fields=${SS_FIELDS}&limit=40`),
      ])

      const nodesMap = new Map<string, any>()
      const links: any[] = []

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

      // --- Data Enrichment from OpenAlex ---
      const arxivId = seed.externalIds?.ArXiv;
      if (arxivId) {
         try {
           const oaData = await oaGet(`arxiv:${arxivId}`);
           if (oaData && oaData.results?.length > 0) {
             const oaResult = oaData.results[0];
             const seedNode = nodesMap.get(paperId);
             if (seedNode) {
                seedNode.openAlexId = oaResult.id;
                seedNode.citationCount = Math.max(seedNode.citationCount, oaResult.cited_by_count);
             }
           }
         } catch (e) {
           console.warn("OpenAlex enrichment failed", e);
         }
      }

      return {
        nodes: Array.from(nodesMap.values()),
        links,
        stats: {
          totalNodes: nodesMap.size,
          references: (refs.data || []).length,
          citations: (cits.data || []).length,
        },
      }
    }, 3600 * 24); // 24 hour cache

    return NextResponse.json(data)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
