/* Agent 2: Parser — Structured Extraction */
import { runAgent } from "../agent-runner";
import { ParserResult, FetcherResult } from "@/types/analysis";

const SYSTEM = `You are a world-class scientific paper analyst. Given a paper's title and abstract, extract ALL of the following fields PRECISELY. Do NOT hallucinate — if info is missing, use null or empty arrays.

Return a JSON object with EXACTLY this schema:
{
  "core_claims": [{"claim": "string", "evidence_type": "empirical|theoretical|ablation|qualitative"}],
  "proposed_method": {
    "name": "string",
    "description": "1-sentence description of the method",
    "key_components": ["string"],
    "novelty_over_prior_work": "string"
  },
  "datasets_used": [{"name": "string", "size": "string", "publicly_available": true}],
  "metrics_reported": [{"metric": "string", "value": "string", "baseline": "string", "dataset": "string"}],
  "explicit_limitations": ["string"],
  "future_work_stated": ["string"],
  "implicit_assumptions": [{"assumption": "string", "consequence_if_false": "string"}],
  "reproducibility": {
    "code_url": "string or empty",
    "data_url": "string or empty",
    "compute_required": "string",
    "reproducibility_score": 7
  },
  "paper_type": "benchmark|method|survey|application|theory"
}`;

export async function runParser(fetched: FetcherResult): Promise<ParserResult> {
  const userPrompt = `TITLE: ${fetched.title}
AUTHORS: ${fetched.authors?.slice(0, 5).join(", ")}
YEAR: ${fetched.year}
VENUE: ${fetched.venue}
CITATIONS: ${fetched.citation_count}
ABSTRACT: ${fetched.abstract}

Extract ALL fields per the schema. Return valid JSON only.`;

  return runAgent<ParserResult>(
    "parser",
    fetched.semantic_scholar_id || fetched.title,
    [
      { role: "system", content: SYSTEM },
      { role: "user", content: userPrompt },
    ]
  );
}
