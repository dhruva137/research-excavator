/* Agent 7: Novelty Scorer — 5-Dimension Scoring */
import { runAgent, safeContext } from "../agent-runner";
import { NoveltyScoreResult, HuntedGap, GitHubGroundingResult, FieldAnalysis } from "@/types/analysis";

const SYSTEM = `You are a novelty and opportunity scorer. Given gaps, GitHub data, and field analysis, score each gap across 5 dimensions.

Return a JSON object with EXACTLY this schema:
{
  "scored_gaps": [
    {
      "gap_id": "GAP_1",
      "scores": {
        "novelty":       { "score": 8, "reasoning": "Why this score" },
        "impact":        { "score": 7, "reasoning": "Why this score" },
        "buildability":  { "score": 6, "reasoning": "Why this score" },
        "timing":        { "score": 9, "reasoning": "Why this score" },
        "defensibility": { "score": 5, "reasoning": "Why this score" }
      },
      "composite_score": 7.2,
      "composite_formula": "0.25*novelty + 0.25*impact + 0.2*buildability + 0.15*timing + 0.15*defensibility",
      "tldr": "One-sentence summary of why this gap matters"
    }
  ]
}

Each score is 0-10. composite_score is the weighted average. Use GitHub repo count as inverse novelty signal (0 repos = high novelty).`;

export async function runNoveltyScorer(
  gaps: HuntedGap[],
  github: GitHubGroundingResult[] | null,
  field: FieldAnalysis | null
): Promise<NoveltyScoreResult> {
  const parts = [`GAPS:\n${safeContext(gaps, "gapHunter")}`];
  if (github) parts.push(`GITHUB DATA:\n${safeContext(github, "githubGrounder")}`);
  if (field) parts.push(`FIELD ANALYSIS:\n${safeContext(field, "fieldAnalyzer")}`);

  return runAgent<NoveltyScoreResult>(
    "noveltyScorer",
    gaps[0]?.gap_id || "nov",
    [
      { role: "system", content: SYSTEM },
      { role: "user", content: parts.join("\n\n") + "\n\nScore all gaps. Return valid JSON." },
    ]
  );
}
