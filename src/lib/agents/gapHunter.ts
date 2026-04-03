/* Agent 5: Gap Hunter — Research Gap Discovery */
import { runAgent, safeContext } from "../agent-runner";
import { GapHunterResult, ParserResult, CitationMapperResult, FieldAnalysis } from "@/types/analysis";

const SYSTEM = `You are an elite research gap analyst. Given a parsed paper and optional citation/field data, identify 3-6 REAL implementation gaps that NO ONE has built yet.

Use this 8-type taxonomy: LIMITATION, ASSUMPTION, BENCHMARK, COMBINATION, TOOLING, SCALE, MODALITY, EVALUATION.

For each gap, provide evidence from the paper text — not vibes.

Return a JSON object with EXACTLY this schema:
{
  "gaps": [
    {
      "gap_id": "GAP_1",
      "type": "LIMITATION|ASSUMPTION|BENCHMARK|COMBINATION|TOOLING|SCALE|MODALITY|EVALUATION",
      "title": "Short title of the gap (5-10 words)",
      "description": "What is missing and why it matters (2-3 sentences)",
      "evidence_from_paper": "Direct quote or specific reference from the paper",
      "what_would_solve_it": "Concrete technical approach to fill this gap",
      "prerequisite_knowledge": ["skill1", "skill2"],
      "risk_if_unbuilt": "What the field loses if nobody builds this"
    }
  ]
}`;

export async function runGapHunter(
  parsed: ParserResult,
  citationMap: CitationMapperResult | null,
  fieldAnalysis: FieldAnalysis | null
): Promise<GapHunterResult> {
  const parts = [`PARSED PAPER:\n${safeContext(parsed, "parser")}`];

  if (citationMap) parts.push(`CITATION MAP:\n${safeContext(citationMap, "citationMapper")}`);
  if (fieldAnalysis) parts.push(`FIELD ANALYSIS:\n${safeContext(fieldAnalysis, "fieldAnalyzer")}`);

  const userPrompt = parts.join("\n\n---\n\n") + "\n\nIdentify 3-6 real gaps. Return valid JSON.";

  return runAgent<GapHunterResult>(
    "gapHunter",
    parsed.proposed_method?.name || "gap",
    [
      { role: "system", content: SYSTEM },
      { role: "user", content: userPrompt },
    ],
    { timeoutMs: 45000, temperature: 0.4 }
  );
}
