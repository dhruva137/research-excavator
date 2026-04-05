/* ────────────────────────────────────────────────────────
 *  /api/trending — Fetch trending CS papers from Semantic Scholar
 *  Uses the "bulk" search endpoint sorted by citation velocity.
 * ──────────────────────────────────────────────────────── */

import { NextRequest, NextResponse } from "next/server";
import { withCache } from "@/lib/cache";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const category = req.nextUrl.searchParams.get("category") || "machine learning";

  try {
    const papers = await withCache(`trending:${category}`, async () => {
      const url = `https://api.semanticscholar.org/graph/v1/paper/search?query=${encodeURIComponent(category)}&fields=title,abstract,year,authors,citationCount,venue,externalIds&sort=citationCount:desc&limit=12&year=2023-2026`;

      const res = await fetch(url, {
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(8000),
      });

      if (!res.ok) throw new Error(`S2 API ${res.status}`);

      const data = await res.json();
      return (data.data || []).map((p: any) => ({
        paperId: p.paperId,
        title: p.title,
        year: p.year,
        venue: p.venue || "Preprint",
        citationCount: p.citationCount || 0,
        authors: (p.authors || []).slice(0, 3).map((a: any) => a.name),
        arxivId: p.externalIds?.ArXiv,
        abstract: (p.abstract || "").slice(0, 200),
      }));
    }, 3600 * 6); // Cache 6 hours

    return NextResponse.json({ papers });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Failed to fetch trending papers" },
      { status: 500 }
    );
  }
}
