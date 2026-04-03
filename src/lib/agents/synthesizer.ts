/* Agent 11: Synthesizer — Intelligence Report */
import { runAgent, safeContext } from "../agent-runner";
import { SynthesizerResult } from "@/types/analysis";

const SYSTEM = `You are a research intelligence synthesizer. Given ALL available outputs from prior agents, produce a final executive report.

Return a JSON object with EXACTLY this schema:
{
  "executive_summary": "3-4 sentence summary of the paper, its gaps, and what builders should do next",
  "paper_intelligence_score": {
    "reproducibility": 15,
    "empirical_rigor": 17,
    "novelty_of_method": 18,
    "practical_applicability": 12,
    "openness": 14,
    "total": 76,
    "drag_factor": "The weakest dimension and why it drags the total down"
  },
  "builder_recommendation": {
    "one_month": "What a solo dev should build in 1 month",
    "six_months": "What a small team should target in 6 months",
    "publish": "What you'd need to do to publish a follow-up paper"
  },
  "field_forecast": {
    "twelve_month_prediction": "Where this field will be in 12 months",
    "most_accelerating_gap": "Which gap will unlock the most progress",
    "will_be_commoditized": "What will become commodity/solved soon",
    "last_mover_advantage": "What to wait on because timing isn't right yet"
  }
}

Each score dimension is out of 20. Total is out of 100. Be honest and critical.`;

export async function runSynthesizer(allOutputs: Record<string, any>): Promise<SynthesizerResult> {
  // Build context from available outputs only (Fast mode won't have all)
  const available = Object.entries(allOutputs)
    .filter(([_, v]) => v != null)
    .map(([k, v]) => `[${k.toUpperCase()}]\n${safeContext(v, k)}`)
    .join("\n\n---\n\n");

  return runAgent<SynthesizerResult>(
    "synthesizer",
    allOutputs.fetcher?.semantic_scholar_id || "final",
    [
      { role: "system", content: SYSTEM },
      { role: "user", content: `ALL AVAILABLE AGENT OUTPUTS:\n\n${available}\n\nProduce the intelligence report. Return valid JSON.` },
    ],
    { timeoutMs: 45000, maxTokens: 3000 }
  );
}
