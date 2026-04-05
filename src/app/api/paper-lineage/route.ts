/* ────────────────────────────────────────────
 *  /api/paper-lineage — Paper DNA Route
 *  Returns temporal evolution graph for paper
 *  genealogy visualization.
 * ──────────────────────────────────────────── */

import { NextRequest, NextResponse } from "next/server";
import { withCache } from "@/lib/cache";

const SS_BASE = "https://api.semanticscholar.org/graph/v1/paper";

async function ssGet(url: string, attempts = 0): Promise<any> {
  const headers: Record<string, string> = {
    "User-Agent": "ResearchExcavator/2.0",
  };
  if (process.env.SEMANTIC_SCHOLAR_API_KEY) {
    headers["x-api-key"] = process.env.SEMANTIC_SCHOLAR_API_KEY;
  }

  try {
    const res = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(12000),
    });

    if (res.status === 429 && attempts < 3) {
      const wait = Math.pow(2, attempts) * 1000 + Math.random() * 1000;
      await new Promise((r) => setTimeout(r, wait));
      return ssGet(url, attempts + 1);
    }

    if (!res.ok) throw new Error(`SS error: ${res.status}`);
    return res.json();
  } catch (e: any) {
    if (attempts < 2) {
      await new Promise((r) => setTimeout(r, 1000));
      return ssGet(url, attempts + 1);
    }
    throw e;
  }
}

export async function GET(req: NextRequest) {
  const paperId = req.nextUrl.searchParams.get("paperId");
  if (!paperId) {
    return NextResponse.json({ error: "Missing paperId" }, { status: 400 });
  }

  try {
    const data = await withCache(
      `lineage:${paperId}`,
      async () => {
        const fields =
          "paperId,title,year,citationCount,influentialCitationCount,fieldsOfStudy";

        // Sequential calls to avoid 429 on free tier
        const seed = await ssGet(`${SS_BASE}/${paperId}?fields=${fields}`);
        const refs = await ssGet(
          `${SS_BASE}/${paperId}/references?fields=${fields}&limit=25`
        );
        const cits = await ssGet(
          `${SS_BASE}/${paperId}/citations?fields=${fields}&limit=40`
        );

        // Build nodes and edges
        const nodes: any[] = [];
        const edges: any[] = [];
        const seen = new Set<string>();

        const addNode = (
          paper: any,
          type: "seed" | "ancestor" | "descendant"
        ) => {
          if (!paper?.paperId || seen.has(paper.paperId)) return;
          seen.add(paper.paperId);
          nodes.push({
            id: paper.paperId,
            title: paper.title || "Untitled",
            year: paper.year || 0,
            citations: paper.citationCount || 0,
            influence: paper.influentialCitationCount || 0,
            fields: paper.fieldsOfStudy || [],
            type,
          });
        };

        addNode(seed, "seed");

        for (const r of refs.data || []) {
          const p = r.citedPaper;
          if (!p?.paperId) continue;
          addNode(p, "ancestor");
          edges.push({
            source: p.paperId,
            target: paperId,
            weight: p.influentialCitationCount || 1,
          });
        }

        for (const c of cits.data || []) {
          const p = c.citingPaper;
          if (!p?.paperId) continue;
          addNode(p, "descendant");
          edges.push({
            source: paperId,
            target: p.paperId,
            weight: p.influentialCitationCount || 1,
          });
        }

        // Timeline data for the beeswarm/timeline view
        const timeline = nodes
          .filter((n) => n.year > 0)
          .sort((a, b) => a.year - b.year);

        // Era summary
        const yearRange = timeline.length
          ? {
              min: timeline[0].year,
              max: timeline[timeline.length - 1].year,
            }
          : { min: 2020, max: 2025 };

        return {
          nodes,
          edges,
          timeline,
          yearRange,
          stats: {
            totalPapers: nodes.length,
            ancestors: nodes.filter((n) => n.type === "ancestor").length,
            descendants: nodes.filter((n) => n.type === "descendant").length,
          },
        };
      },
      3600 * 24
    );

    return NextResponse.json(data);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
