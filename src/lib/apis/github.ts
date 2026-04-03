import { withCache } from '../cache'

export async function searchGithub(query: string, maxResults = 3) {
  return withCache(`gh-search:${query}:${maxResults}`, async () => {
    try {
      const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&sort=stars&order=desc&per_page=${maxResults}`
      const headers: Record<string, string> = { 'User-Agent': 'ResearchExcavator/1.0' }
      if (process.env.GITHUB_TOKEN) {
        headers['Authorization'] = `Bearer ${process.env.GITHUB_TOKEN}`
      }
      
      const res = await fetch(url, { headers, signal: AbortSignal.timeout(8000) })
      if (!res.ok) throw new Error(`GH fetch failed: ${res.statusText}`)
      const data = await res.json()
      
      return (data.items || []).map((i: any) => ({
        name: i.full_name,
        url: i.html_url,
        description: i.description,
        stars: i.stargazers_count,
        language: i.language
      }))
    } catch (e) {
      console.warn(`[GitHub API] Search failed for ${query}`, e)
      return []
    }
  })
}
