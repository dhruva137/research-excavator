import { NextRequest, NextResponse } from "next/server";
import { withCache } from "@/lib/cache";

export async function POST(req: NextRequest) {
  try {
    const { paperId } = await req.json();

    if (!paperId) {
      return NextResponse.json({ error: "Missing paper identifier" }, { status: 400 });
    }

    const data = await withCache(`paper:${paperId}`, async () => {
      const apiUrl = `https://api.semanticscholar.org/graph/v1/paper/${encodeURIComponent(paperId)}?fields=title,abstract,year,authors,citationCount,fieldsOfStudy,venue,externalIds`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);

      try {
        const response = await fetch(apiUrl, {
          signal: controller.signal,
          headers: {
            "Content-Type": "application/json",
          },
        });
        
        clearTimeout(timeoutId);

        if (response.status === 404) throw new Error("Paper not found");
        if (response.status === 429) throw new Error("Rate limited");
        if (!response.ok) throw new Error(response.statusText);

        return await response.json();
      } catch (err) {
        clearTimeout(timeoutId);
        throw err;
      }
    }, 86400 * 30); // 30 day cache

    return NextResponse.json({ paper: data }, { status: 200 });
  } catch (error: any) {
    if (error.name === "AbortError") {
      return NextResponse.json({ error: "Semantic Scholar API timed out" }, { status: 504 });
    }
    console.error("Error fetching paper:", error);
    return NextResponse.json({ error: "Internal Server Error fetching paper" }, { status: 500 });
  }
}
