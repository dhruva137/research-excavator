import { withCache } from '../cache'

export async function fetchArxivMetadata(arxivId: string) {
  return withCache(`arxiv:${arxivId}`, async () => {
    try {
      const url = `https://export.arxiv.org/api/query?id_list=${arxivId}`
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
      if (!res.ok) throw new Error('Arxiv fetch failed')
      const text = await res.text()
      const titleMatch = text.match(/<title>([\s\S]*?)<\/title>/)
      const absMatch = text.match(/<summary>([\s\S]*?)<\/summary>/)
      return {
        title: titleMatch ? titleMatch[1].replace(/\n/g, ' ').trim() : '',
        abstract: absMatch ? absMatch[1].replace(/\n/g, ' ').trim() : ''
      }
    } catch (e) {
      console.warn(`[Arxiv API] failed for ${arxivId}:`, e)
      return null
    }
  }, 86400 * 30) // 30 days cache for immutable papers
}
