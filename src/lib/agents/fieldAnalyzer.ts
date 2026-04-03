/* Agent 4: Field Analyzer */
import { runAgent } from "../agent-runner";
import { FieldAnalysis, FetcherResult } from "@/types/analysis";

const SYSTEM = `You are an expert research field analyst. Given a paper, assess the state of its field.

Return a JSON object with EXACTLY this schema:
{
  "field_name": "Name of the research field",
  "field_age_years": 5,
  "velocity": "exploding|fast|steady|slowing|stagnant",
  "velocity_reasoning": "Why this velocity",
  "saturation_level": 6,
  "saturation_reasoning": "How saturated the field is (1-10)",
  "entry_barrier": "low|medium|high",
  "entry_barrier_reasoning": "What's needed to enter this field",
  "dominant_institutions": ["Google", "OpenAI"],
  "open_source_health": "strong|moderate|weak",
  "best_time_to_build": "now|6_months|too_early|too_late",
  "timing_reasoning": "Why this is the right/wrong time to build"
}`;

export async function runFieldAnalyzer(fetched: FetcherResult): Promise<FieldAnalysis> {
  return runAgent<FieldAnalysis>(
    "fieldAnalyzer",
    fetched.semantic_scholar_id || fetched.title,
    [
      { role: "system", content: SYSTEM },
      {
        role: "user",
        content: `PAPER: ${fetched.title} (${fetched.year})
VENUE: ${fetched.venue}
CITATIONS: ${fetched.citation_count}
ABSTRACT: ${fetched.abstract?.slice(0, 1500)}

Analyze the field this paper belongs to. Return valid JSON.`,
      },
    ]
  );
}
