import { withCache } from '../cache'

export async function searchSemanticScholar(query: string, maxResults = 5) {
  return withCache(`ss-search:${query}:${maxResults}`, async () => {
    try {
      const url = `https://api.semanticscholar.org/graph/v1/paper/search?query=${encodeURIComponent(query)}&limit=${maxResults}&fields=title,authors,year,citationCount`
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
      if (!res.ok) throw new Error('SS fetch failed')
      const data = await res.json()
      return data.data || []
    } catch(e) {
      console.warn(`[SS API] Search failed for ${query}`, e)
      return []
    }
  })
}
