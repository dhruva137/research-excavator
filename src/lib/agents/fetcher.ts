/* Agent 1: Fetcher */
import { runAgent } from "../agent-runner";
import { FetcherResult } from "@/types/analysis";
import { resolvePaperId } from "../resolvePaperId";

const SYSTEM = `You are a paper metadata extractor. Given a URL, extract info. Return valid JSON.`;

export async function runFetcher(paperUrl: string, paperData?: any): Promise<FetcherResult> {
  // Try direct API first (no LLM)
  if (paperData) {
    return {
      title: paperData.title, authors: (paperData.authors || []).map((a: any) => a.name || a),
      year: paperData.year, abstract: paperData.abstract || "",
      arxiv_id: paperData.externalIds?.ArXiv, semantic_scholar_id: paperData.paperId,
      pdf_url: paperData.openAccessPdf?.url, venue: paperData.venue,
      citation_count: paperData.citationCount || 0, influential_citation_count: paperData.influentialCitationCount || 0,
    };
  }

  const paperId = resolvePaperId(paperUrl);
  if (paperId) {
    let attempts = 0;
    while (attempts < 3) {
      try {
        const res = await fetch(`https://api.semanticscholar.org/graph/v1/paper/${encodeURIComponent(paperId)}?fields=title,abstract,year,authors,citationCount,influentialCitationCount,venue,externalIds,openAccessPdf`, {
          signal: AbortSignal.timeout(5000)
        });
        if (res.ok) {
          const d = await res.json();
          return {
            title: d.title, authors: (d.authors || []).map((a: any) => a.name),
            year: d.year, abstract: d.abstract || "",
            arxiv_id: d.externalIds?.ArXiv, semantic_scholar_id: d.paperId,
            pdf_url: d.openAccessPdf?.url, venue: d.venue,
            citation_count: d.citationCount || 0, influential_citation_count: d.influentialCitationCount || 0,
          };
        }
        if (res.status === 429) {
          await new Promise(r => setTimeout(r, 2000));
        } else {
          break; // Don't retry non-429 errors from API status
        }
      } catch (e) {
        await new Promise(r => setTimeout(r, 1000));
      }
      attempts++;
    }
  }

  // Fallback to model
  return runAgent<FetcherResult>("fetcher", paperUrl, [
    { role: "system", content: SYSTEM },
    { role: "user", content: `URL: ${paperUrl}` },
  ]);
}
