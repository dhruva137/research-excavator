import { NextRequest, NextResponse } from "next/server";
import { decomposePaper } from "@/lib/agents/decomposer";
import { classifyGap } from "@/lib/agents/classifier";
import { withCache } from "@/lib/cache";

export async function POST(req: NextRequest) {
  try {
    const { paper } = await req.json();

    if (!paper || !paper.paperId) {
      return NextResponse.json({ error: "Missing paper metadata" }, { status: 400 });
    }

    const result = await withCache(`lite:${paper.paperId}`, async () => {
      const decomposition = await decomposePaper(paper);
      const classification = await classifyGap(paper, decomposition, { githubRepos: [], relatedPapers: [], packages: [] });
      
      return { 
        paperId: paper.paperId,
        title: paper.title,
        gapType: classification.gapType,
        confidence: classification.confidence,
        gapScore: Math.round(classification.confidence * 9)
      };
    }, 86400 * 7);

    return NextResponse.json(result);
  } catch (err: any) {
    console.error("Lite analysis failed:", err);
    return NextResponse.json({ error: "Lite analysis failed" }, { status: 500 });
  }
}
