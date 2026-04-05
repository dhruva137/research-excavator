/* ────────────────────────────────────────────────────────
 *  FAST ANALYZER — Groq-powered single-shot analysis
 *  Calls Groq API directly for sub-5-second inference.
 *  Optimized for Groq's constraints:
 *    - 8k max output tokens
 *    - Compact prompt to stay within rate limits
 *    - json_object response format for reliable parsing
 *    - Fallback to OpenRouter if Groq is unavailable
 * ──────────────────────────────────────────────────────── */

import { runAgent, repairJSON } from "../agent-runner";
import { withCache } from "../cache";
import { FetcherResult } from "@/types/analysis";

// Compact system prompt — optimized for Groq's speed + token efficiency
const SYSTEM = `You are a research intelligence engine. Analyze the paper and return JSON with exactly these 4 keys:

{
  "parser": {
    "core_claims": [{"claim": "...", "evidence_type": "empirical|theoretical|ablation|qualitative"}],
    "proposed_method": {"name": "...", "description": "...", "key_components": ["..."], "novelty_over_prior_work": "..."},
    "datasets_used": [{"name": "...", "size": "...", "publicly_available": true}],
    "metrics_reported": [{"metric": "...", "value": "...", "baseline": "...", "dataset": "..."}],
    "explicit_limitations": ["..."],
    "future_work_stated": ["..."],
    "implicit_assumptions": [{"assumption": "...", "consequence_if_false": "..."}],
    "reproducibility": {"code_url": "", "data_url": "", "compute_required": "...", "reproducibility_score": 7},
    "paper_type": "method|benchmark|survey|application|theory"
  },
  "gapHunter": {
    "gaps": [
      {"gap_id": "GAP_1", "type": "LIMITATION|ASSUMPTION|BENCHMARK|COMBINATION|TOOLING|SCALE|MODALITY|EVALUATION", "title": "...", "description": "...", "evidence_from_paper": "...", "what_would_solve_it": "...", "prerequisite_knowledge": ["..."], "risk_if_unbuilt": "..."}
    ]
  },
  "buildPlanner": {
    "plans": [
      {"gap_id": "GAP_1", "project_name": "...", "one_line_pitch": "...", "milestones": [{"week": "1-2", "title": "...", "deliverable": "...", "validation": "..."}], "suggested_stack": {"language": "Python", "key_libraries": ["..."], "infrastructure": "...", "why_this_stack": "..."}, "first_line_of_code": "...", "reference_papers_to_read_first": ["..."], "open_source_to_fork_or_study": ["..."]}
    ]
  },
  "synthesizer": {
    "executive_summary": "...",
    "paper_intelligence_score": {"reproducibility": 15, "empirical_rigor": 17, "novelty_of_method": 18, "practical_applicability": 12, "openness": 14, "total": 76, "drag_factor": "..."},
    "builder_recommendation": {"one_month": "...", "six_months": "...", "publish": "..."},
    "field_forecast": {"twelve_month_prediction": "...", "most_accelerating_gap": "...", "will_be_commoditized": "...", "last_mover_advantage": "..."}
  }
}

Rules: Find 3-4 real gaps. Build plans for top 2. Scores honest (each /20, total /100). Be concise.`;

export interface FastAnalysisResult {
  parser: any;
  gapHunter: any;
  buildPlanner: any;
  synthesizer: any;
}

// Direct Groq call — bypasses OpenRouter entirely for speed
async function callGroq(messages: any[], maxTokens: number = 4000): Promise<string | null> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey || apiKey.trim().length === 0 || apiKey === "gsk_your-key-here") {
    console.warn(`[Groq] GROQ_API_KEY is not configured. Value: ${apiKey ? `"${apiKey.slice(0, 8)}..."` : "undefined/empty"}`);
    return null;
  }

  console.log(`[Groq] Using key: ${apiKey.slice(0, 12)}... (len=${apiKey.length})`);

  try {
    let attempts = 0;
    while (attempts < 2) {
      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          messages,
          temperature: 0.2,
          max_tokens: maxTokens,
          response_format: { type: "json_object" },
        }),
        signal: AbortSignal.timeout(30000),
      });

      if (response.ok) {
        const data = await response.json();
        console.log(`[Groq] Success! Model: ${data.model}, Usage: ${JSON.stringify(data.usage || {})}`);
        return data.choices?.[0]?.message?.content || null;
      }

      const errText = await response.text();
      console.warn(`[Groq] HTTP ${response.status}: ${errText.slice(0, 300)}`);

      if (response.status === 429 && attempts < 1) {
        console.warn("[Groq] Rate limited (429), retrying in 3s...");
        await new Promise(r => setTimeout(r, 3000));
        attempts++;
        continue;
      }

      // For 401/403, log clear message about key issues
      if (response.status === 401 || response.status === 403) {
        console.error(`[Groq] Authentication failed (${response.status}). Key may be invalid or expired.`);
      }

      return null;
    }
    return null;
  } catch (err: any) {
    console.warn(`[Groq] Error: ${err.message?.slice(0, 200)}`);
    return null;
  }
}

export async function runFastAnalysis(fetched: FetcherResult): Promise<FastAnalysisResult> {
  const cacheKey = `groq12:fast:${fetched.semantic_scholar_id || fetched.title}`;

  return withCache(cacheKey, async () => {
    // Truncate abstract to ~800 chars to keep prompt compact for Groq
    const abstract = (fetched.abstract || "").slice(0, 800);

    const userPrompt = `Analyze this paper. Return JSON with parser, gapHunter, buildPlanner, synthesizer.

Title: ${fetched.title}
Authors: ${(fetched.authors || []).slice(0, 4).join(", ")}
Year: ${fetched.year}  Venue: ${fetched.venue}  Citations: ${fetched.citation_count}
Abstract: ${abstract}`;

    const messages = [
      { role: "system", content: SYSTEM },
      { role: "user", content: userPrompt },
    ];

    // Primary: Groq (sub-5s)
    console.log("[fast] Attempting Groq (llama-3.3-70b-versatile)...");
    const groqRaw = await callGroq(messages, 4000);

    if (groqRaw) {
      const parsed = repairJSON(groqRaw);
      if (parsed?.parser && parsed?.gapHunter) {
        console.log("[fast] Groq succeeded.");
        return parsed as FastAnalysisResult;
      }
      console.warn("[fast] Groq returned invalid structure, falling back to OpenRouter.");
    }

    // Fallback: OpenRouter (slower but reliable)
    console.log("[fast] Falling back to OpenRouter...");
    return runAgent<FastAnalysisResult>(
      "parser",
      `fast:${fetched.semantic_scholar_id || fetched.title}`,
      messages,
      { timeoutMs: 60000, maxTokens: 4000, temperature: 0.3 }
    );
  }, 3600 * 24);
}
