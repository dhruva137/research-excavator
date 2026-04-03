/* Agent 9: Build Planner */
import { runAgent, safeContext } from "../agent-runner";
import { BuildPlannerResult, HuntedGap, ScoredGap, DifficultyModel } from "@/types/analysis";

const SYSTEM = `You are a senior software architect and build strategist. Given research gaps (either scored or raw), create actionable build plans for the top 3 most promising gaps.

Return a JSON object with EXACTLY this schema:
{
  "plans": [
    {
      "gap_id": "GAP_1",
      "project_name": "catchy-project-name",
      "one_line_pitch": "One sentence pitch for what this project does",
      "milestones": [
        {"week": "1-2", "title": "Foundation", "deliverable": "what you ship", "validation": "how you know it works"}
      ],
      "suggested_stack": {
        "language": "Python",
        "key_libraries": ["torch", "transformers"],
        "infrastructure": "single GPU",
        "why_this_stack": "reason"
      },
      "first_line_of_code": "actual code snippet to start the project",
      "reference_papers_to_read_first": ["paper title"],
      "open_source_to_fork_or_study": ["repo name"]
    }
  ]
}`;

export async function runBuildPlanner(
  gaps: (ScoredGap | HuntedGap)[],
  difficultyModels: DifficultyModel[]
): Promise<BuildPlannerResult> {
  // Take top 3 — handle both ScoredGap (has composite_score) and HuntedGap (no score)
  const top3 = [...gaps]
    .sort((a: any, b: any) => (b.composite_score ?? 5) - (a.composite_score ?? 5))
    .slice(0, 3);

  const parts = [`TOP GAPS:\n${safeContext(top3, "gaps")}`];
  if (difficultyModels && difficultyModels.length > 0) {
    parts.push(`DIFFICULTY MODELS:\n${safeContext(difficultyModels, "difficultyModeler")}`);
  }

  return runAgent<BuildPlannerResult>(
    "buildPlanner",
    (top3[0] as any)?.gap_id || "plan",
    [
      { role: "system", content: SYSTEM },
      { role: "user", content: parts.join("\n\n") + "\n\nCreate build plans for these gaps. Return valid JSON." },
    ]
  );
}
