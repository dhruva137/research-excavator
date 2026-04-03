import { withCache } from '../cache'

export async function searchOpenAlex(query: string, maxResults = 5) {
  return withCache(`oa-search:${query}:${maxResults}`, async () => {
    try {
      // polite pool requires mailto
      const url = `https://api.openalex.org/works?search=${encodeURIComponent(query)}&per-page=${maxResults}&mailto=hello@example.com`
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
      if (!res.ok) throw new Error('OA fetch failed')
      const data = await res.json()
      return (data.results || []).map((r: any) => ({
        id: r.id,
        title: r.title,
        cited_by_count: r.cited_by_count,
        publication_year: r.publication_year
      }))
    } catch (e) {
      console.warn(`[OpenAlex API] Search failed for ${query}`, e)
      return []
    }
  })
}
