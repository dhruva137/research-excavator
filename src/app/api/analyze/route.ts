import { NextRequest, NextResponse } from "next/server";
import Groq from "groq-sdk";

// In-memory rate limiting (resets on server restart, good enough for Phase 4)
const rateLimitMap = new Map<string, { count: number; windowStart: number }>();
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute
const MAX_REQUESTS_PER_WINDOW = 5;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const record = rateLimitMap.get(ip);

  if (!record || now - record.windowStart > RATE_LIMIT_WINDOW_MS) {
    rateLimitMap.set(ip, { count: 1, windowStart: now });
    return true;
  }

  if (record.count >= MAX_REQUESTS_PER_WINDOW) {
    return false;
  }

  record.count += 1;
  return true;
}

export async function POST(req: NextRequest) {
  // Check Rate Limit (Phase 4 requirement)
  const ip = req.headers.get("x-forwarded-for") || "unknown-ip";
  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: "Too many requests. Research Excavator is free — please slow down." },
      { status: 429 }
    );
  }

  if (!process.env.GROQ_API_KEY) {
    return NextResponse.json(
      { error: "Invalid Groq API key. Check GROQ_API_KEY in .env.local" },
      { status: 401 }
    );
  }

  const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

  try {
    const { paper } = await req.json();

    if (!paper) {
      return NextResponse.json({ error: "Missing paper object" }, { status: 400 });
    }

    const systemPrompt = `You are Research Excavator, a tool that identifies the implementation gap between a research paper and a production-quality open-source tool.

Your audience is developers and indie hackers who want to build real things from research. Be specific, practical, and evidence-aware.

Rules:
- Prefer conservative truth over dramatic novelty.
- Do NOT claim an entire category is missing unless the paper strongly implies that and the context clearly supports it.
- Distinguish between:
  1) no implementation of this exact paper,
  2) related tools exist but are fragmented,
  3) existing tools are hard to use,
  4) tools exist but are not production-ready,
  5) tools exist but are not adapted to this domain/use case.
- If related tooling likely exists, frame the gap as integration, usability, reproducibility, deployment, evaluation, or domain specialization — not nonexistence.
- Hooks must be benchmark-scoped and falsifiable. Never turn a paper result into a universal product guarantee.
- Return ONLY valid JSON. No markdown, no explanation, no preamble.`;

    const userPrompt = `Analyze this paper for its implementation gap.

TITLE: ${paper.title}
AUTHORS: ${paper.authors?.slice(0, 3).map((a: any) => a.name).join(", ")}
YEAR: ${paper.year}
VENUE: ${paper.venue || "Unknown"}
CITATIONS: ${paper.citationCount}
FIELDS: ${paper.fieldsOfStudy?.join(", ") || "Unknown"}
ABSTRACT: ${paper.abstract?.slice(0, 2000)}

Think like a skeptical builder. Your job is NOT to say "nothing exists" unless that is very likely true.
First infer what kind of gap this is.

Gap types:
- "missing-reference-implementation" = the paper's exact method is not available as a clean open-source implementation
- "fragmented-workflow" = pieces exist, but users must stitch together multiple tools
- "poor-usability" = tooling exists, but setup/integration is too painful for normal developers
- "missing-deployment-layer" = research code may exist, but no clean serving/deployment path exists
- "missing-evaluation-layer" = the method exists, but no reusable benchmark/eval harness exists
- "domain-specialization-gap" = general tooling exists, but not for this domain/use case
- "weak-gap" = the paper is interesting, but the implementation gap is small or unclear

Scoring rules:
- proofStrength (1-10):
  1-3 = speculative or weak empirical evidence
  4-6 = decent empirical result but narrow validation
  7-8 = strong experiments, reproducible framing, credible result
  9-10 = highly rigorous, broad validation, very strong evidence

- practicalValue (1-10):
  1-3 = mostly academic or niche
  4-6 = useful in some workflows
  7-8 = clearly useful to many builders/research engineers
  9-10 = strong practical leverage if productized

- toolingQuality (1-10): score the CURRENT STATE OF RELATED TOOLING IN THE AREA, not whether this exact paper has a package
  1-2 = almost no usable tooling in this area
  3-4 = very rough / mostly research code
  5-6 = usable but fragmented or painful
  7-8 = good tooling already exists, but there may still be a niche gap
  9-10 = mature tooling exists; gap is probably weak

- confidence (1-10):
  How confident are you that this gap is real and not just overstated wording?

Important constraints:
- The "claim" must describe the paper's main result, but avoid absolute words unless the abstract supports them.
- The "gap" must be specific and honest. Prefer "there is no clean open-source implementation of this method" over "there is no tooling for X" when related tools likely exist.
- The "hook" must be a benchmark-scoped product claim, not a universal guarantee. Good example: "Reproduce the paper's steering setup on a small benchmark with two forward passes per step."
- If the paper sounds early, narrow, or hard to generalize, lower confidence.
- If related tooling likely exists, do not set toolingQuality below 5 unless the abstract strongly suggests a genuinely empty area.
- If the gap feels weak, use gapType = "weak-gap" and make the repoName/tool concept narrower and more honest.

Before writing the gap, silently ask: "Am I claiming nonexistence when the more honest claim is poor integration, missing packaging, weak reproducibility, or domain mismatch?" If yes, choose the narrower claim.

Return this exact JSON structure:
{
  "domain": "2-3 word domain label",
  "claim": "One sentence: the single most useful thing this paper demonstrates",
  "gapType": "one of the gap types above",
  "gap": "One sentence: the most realistic missing implementation or tooling layer around this result",
  "repoName": "A kebab-case GitHub repo name, max 4 words, descriptive not gimmicky",
  "hook": "One sentence: a falsifiable benchmark-scoped README claim, without universal promises",
  "buildPlan": [
    {"session": "S1", "artifact": "specific thing that gets built and is demoable"},
    {"session": "S2", "artifact": "specific thing that gets built and is demoable"},
    {"session": "S3", "artifact": "specific thing that gets built and is demoable"},
    {"session": "S4", "artifact": "specific thing that gets built and is demoable"}
  ],
  "demoMoment": "One sentence: what specific number, chart, or side-by-side behavior appears when the tool works",
  "scores": {
    "proofStrength": <integer 1-10>,
    "practicalValue": <integer 1-10>,
    "toolingQuality": <integer 1-10>,
    "confidence": <integer 1-10>
  },
  "gapScore": <integer: round((proofStrength * practicalValue * confidence / (toolingQuality + 1)) * 2), max 99>,
  "freeStack": "The exact pip install or npm install command to get started with free tools only"
}`;

    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      response_format: { type: "json_object" },
      temperature: 0.7,
      max_tokens: 1200,
    });

    const output = completion.choices[0]?.message?.content || "{}";
    
    // Parse to ensure valid JSON
    let analysis;
    try {
      analysis = JSON.parse(output);
    } catch {
      // Retry logic if parsing fails
      const retryCompletion = await groq.chat.completions.create({
        model: "llama-3.3-70b-versatile",
        messages: [
          { role: "system", content: systemPrompt + " Return only JSON, no other text." },
          { role: "user", content: userPrompt },
        ],
        response_format: { type: "json_object" },
        temperature: 0.2, // Lower temp on retry
      });
      analysis = JSON.parse(retryCompletion.choices[0]?.message?.content || "{}");
    }

    // Validate required fields exist loosely
    if (!analysis.domain || !analysis.buildPlan) {
      throw new Error("Invalid structure returned from Groq");
    }

    return NextResponse.json({ analysis }, { status: 200 });
  } catch (error: any) {
    console.error("Error analyzing paper:", error);
    if (error.status === 429) {
      return NextResponse.json({ error: "Groq rate limit hit. Free tier allows 30 req/min. Wait a moment." }, { status: 429 });
    }
    return NextResponse.json(
      { error: "Analysis failed. Groq may be slow or unresponsive. Try again." },
      { status: 500 }
    );
  }
}
