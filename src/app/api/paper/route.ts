import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { arxivId } = await req.json();

    if (!arxivId) {
      return NextResponse.json({ error: "Missing arxivId" }, { status: 400 });
    }

    // Check if it's a Semantic Scholar ID hash or an arXiv ID
    const isS2Id = /^[0-9a-f]{40}$/i.test(arxivId);
    const identifier = isS2Id ? arxivId : `arXiv:${arxivId}`;

    // Call Semantic Scholar API (Free no-auth API)
    const apiUrl = `https://api.semanticscholar.org/graph/v1/paper/${identifier}?fields=title,abstract,year,authors,citationCount,fieldsOfStudy,venue,externalIds`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000); // Wait bit longer for Semantic Scholar before failing

    const response = await fetch(apiUrl, {
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
      },
    });
    
    clearTimeout(timeoutId);

    if (response.status === 404) {
      return NextResponse.json({ error: "Paper not found on Semantic Scholar" }, { status: 404 });
    }

    if (response.status === 429) {
      return NextResponse.json({ error: "Semantic Scholar rate limited. Wait 10 seconds." }, { status: 429 });
    }

    if (!response.ok) {
      return NextResponse.json({ error: `Semantic Scholar Error: ${response.statusText}` }, { status: response.status });
    }

    const data = await response.json();
    return NextResponse.json({ paper: data }, { status: 200 });
  } catch (error: any) {
    if (error.name === "AbortError") {
      return NextResponse.json({ error: "Semantic Scholar API timed out" }, { status: 504 });
    }
    console.error("Error fetching paper:", error);
    return NextResponse.json({ error: "Internal Server Error fetching paper" }, { status: 500 });
  }
}
