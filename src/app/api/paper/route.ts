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
      const fetchWithRetry = async (attempts = 0): Promise<any> => {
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

          if (response.status === 429 && attempts < 3) {
            const wait = Math.pow(2, attempts) * 1000 + Math.random() * 1000;
            await new Promise((r) => setTimeout(r, wait));
            return fetchWithRetry(attempts + 1);
          }

          if (response.status === 404) throw new Error("Paper not found");
          if (!response.ok) throw new Error(`SS error: ${response.status}`);

          return await response.json();
        } catch (err: any) {
          clearTimeout(timeoutId);
          if (err.name === "AbortError" && attempts < 1) {
            return fetchWithRetry(attempts + 1);
          }
          throw err;
        }
      };

      return await fetchWithRetry();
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
