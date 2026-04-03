/* Agent 3: Citation Mapper — Intellectual Lineage */
import { runAgent, safeContext } from "../agent-runner";
import { CitationMapperResult, FetcherResult } from "@/types/analysis";

const SYSTEM = `You are mapping the intellectual lineage of a research paper. Given its references (parents) and citations (children), identify the most foundational ancestors and most significant follow-up work.

Return a JSON object with EXACTLY this schema:
{
  "foundational_parents": [
    {
      "title": "Paper title",
      "year": 2020,
      "why_foundational": "Why this paper is a key ancestor",
      "influence_type": "method|dataset|evaluation|framing"
    }
  ],
  "significant_children": [
    {
      "title": "Paper title",
      "year": 2024,
      "what_they_extended": "How they built on the original",
      "citation_count": 150
    }
  ],
  "white_space_in_graph": "A 1-2 sentence description of the gap in the citation graph — what combination no one has tried"
}

Select 3-5 parents and 3-5 children. Focus on the most influential ones.`;

async function ssFetch(url: string) {
  const res = await fetch(url, {
    headers: { "User-Agent": "ResearchExcavator" },
    signal: AbortSignal.timeout(10000),
  });
  return res.ok ? await res.json() : { data: [] };
}

export async function runCitationMapper(fetched: FetcherResult): Promise<CitationMapperResult> {
  const paperId = fetched.semantic_scholar_id;
  if (!paperId) throw new Error("Need paper ID for citation mapping");

  const [refsData, citsData] = await Promise.all([
    ssFetch(
      `https://api.semanticscholar.org/graph/v1/paper/${encodeURIComponent(paperId)}/references?fields=title,year,citationCount,influentialCitationCount,abstract&limit=30`
    ),
    ssFetch(
      `https://api.semanticscholar.org/graph/v1/paper/${encodeURIComponent(paperId)}/citations?fields=title,year,citationCount,abstract&limit=40`
    ),
  ]);

  return runAgent<CitationMapperResult>("citationMapper", paperId, [
    { role: "system", content: SYSTEM },
    {
      role: "user",
      content: `PAPER: ${fetched.title} (${fetched.year})\n\nREFERENCES (papers this cites):\n${JSON.stringify(refsData?.data || refsData, null, 1).slice(0, 4000)}\n\nCITATIONS (papers that cite this):\n${JSON.stringify(citsData?.data || citsData, null, 1).slice(0, 4000)}\n\nReturn valid JSON with foundational_parents, significant_children, and white_space_in_graph.`,
    },
  ]);
}
