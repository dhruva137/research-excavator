import { callAgent } from "./utils";
import { GapAnalysis } from "@/types/analysis";

export interface Critique {
  objection: string;
  severity: "minor" | "major" | "critical";
  survivesScrutiny: boolean;
  revisedGapScore: number;
  weakOpportunity: boolean; // Flag to indicate if the gap should be deprioritized
}

export async function critiqueReport(
  analysis: GapAnalysis,
  surveyRepos: string[]
): Promise<Critique> {
  const systemPrompt = `You are a Research Critic. Your goal is to find fatal flaws in a proposed implementation gap.
  
  You MUST identify at least one "major" objection if any of these conditions are met:
  - There is a GitHub repository with >500 stars that directly implements this.
  - The paper has a known official implementation linked in the metadata.
  - The field has >3 established production libraries (list them).
  - The paper's core claims were superseded by a more recent work (name it).
  
  Guidelines:
  - survivesScrutiny: true ONLY if no major or critical objections are found.
  - verdict: A single sentence of 10+ words summarizing your judgment. NEVER return an empty string.
  - If you find a major objection, set "weakOpportunity" to true and lower the "revisedGapScore" significantly.
  - If the gap is actually strong and you cannot find a fatal flaw after deep skepticism, set "severity" to "minor" and "weakOpportunity" to false.
  - freeStack: MUST be a non-empty string of shell commands. Example: 'pip install transformers torch'. NEVER return an empty string.
  
  Return ONLY a JSON object.`;

  const userPrompt = `REPORT: ${JSON.stringify(analysis)}
  SURVEY REPOS: ${surveyRepos.join(", ")}
  
  Critique this report. If the core repo exists, call it out.`;

  return callAgent<Critique>(
    "critic",
    analysis.repoName,
    systemPrompt,
    userPrompt
  );
}
