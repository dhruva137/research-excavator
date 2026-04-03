/* Agent 8: Difficulty Modeler */
import { runAgent, safeContext } from "../agent-runner";
import { DifficultyResult, HuntedGap, ParserResult } from "@/types/analysis";

const SYSTEM = `You are an engineering difficulty estimator. Given research gaps and parsed paper data, estimate the real-world difficulty of building each gap.

Return a JSON object with EXACTLY this schema:
{
  "models": [
    {
      "gap_id": "GAP_1",
      "time_estimate": {
        "solo_engineer_months": 3,
        "small_team_months": 1.5,
        "confidence": "high|medium|low"
      },
      "team_profile_needed": "ML engineer with NLP experience",
      "compute_cost_estimate": "$50-200/month on cloud GPU",
      "data_requirements": "What data is needed and where to get it",
      "hardest_part": "The single hardest technical challenge",
      "failure_modes": ["What could go wrong"],
      "good_starter_experiment": "A minimal experiment to validate the approach in 1-2 days"
    }
  ]
}`;

export async function runDifficultyModeler(gaps: HuntedGap[], parsed: ParserResult): Promise<DifficultyResult> {
  return runAgent<DifficultyResult>(
    "difficultyModeler",
    gaps[0]?.gap_id || "diff",
    [
      { role: "system", content: SYSTEM },
      {
        role: "user",
        content: `GAPS:\n${safeContext(gaps, "gapHunter")}\n\nPAPER CONTEXT:\n${safeContext(parsed, "parser")}\n\nEstimate difficulty for each gap. Return valid JSON.`,
      },
    ]
  );
}
