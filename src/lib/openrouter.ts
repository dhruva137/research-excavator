/* ────────────────────────────────────────────────────────
 *  OpenRouter Multi-Model Agent Caller — V6 (11-Agent)
 *  Routes each agent to the optimal FREE model.
 *  All models use the :free suffix → $0 cost.
 * ──────────────────────────────────────────────────────── */

import { withCache } from "./cache";

// ─── Model Routing Table (April 2026 free tier) ──────
export const AGENT_MODELS: Record<string, string | null> = {
  fetcher:           "meta-llama/llama-3.1-8b-instruct:free",
  parser:            "google/gemma-2-9b-it:free",               // Using stable Gemma 2
  citationMapper:    "deepseek/deepseek-r1:free",
  fieldAnalyzer:     "mistralai/mistral-7b-instruct:free",
  gapHunter:         "deepseek/deepseek-r1:free",
  githubGrounder:    null,
  noveltyScorer:     "deepseek/deepseek-chat:free",
  difficultyModeler: "google/gemma-2-9b-it:free",
  buildPlanner:      "meta-llama/llama-3.1-8b-instruct:free",
  repoSpecifier:     "qwen/qwen-2.5-coder-32b:free",            // Very stable coding ID
  synthesizer:       "meta-llama/llama-3.1-8b-instruct:free",
};

// ─── Per-agent temperature ───────────────────────────
const AGENT_TEMPS: Record<string, number> = {
  fetcher: 0.1,
  parser: 0.1,
  citationMapper: 0.2,
  fieldAnalyzer: 0.2,
  gapHunter: 0.3,
  noveltyScorer: 0.1,
  difficultyModeler: 0.2,
  buildPlanner: 0.4,
  repoSpecifier: 0.2,
  synthesizer: 0.4,
};

// ─── Per-agent max tokens ────────────────────────────
const AGENT_MAX_TOKENS: Record<string, number> = {
  fetcher: 1000,
  parser: 3000,
  citationMapper: 2000,
  fieldAnalyzer: 1500,
  gapHunter: 4000,
  noveltyScorer: 3000,
  difficultyModeler: 2500,
  buildPlanner: 4000,
  repoSpecifier: 3000,
  synthesizer: 4000,
};

export interface OpenRouterMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export async function callOpenRouter<T>(
  agentName: string,
  cacheKey: string,
  messages: OpenRouterMessage[],
  useJson: boolean = true
): Promise<T> {
  const fullCacheKey = `or7:${agentName}:${cacheKey}`;

  return withCache(fullCacheKey, async () => {
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey || apiKey.trim().length === 0 || apiKey === "sk-or-v1-your-key-here" || apiKey === "YOUR_OPENROUTER_KEY_HERE") {
      throw new Error(
        `OPENROUTER_API_KEY is not configured. Current value: ${apiKey ? `"${apiKey.slice(0, 8)}..."` : "undefined/empty"}. ` +
        `Set it in Vercel Dashboard → Project Settings → Environment Variables.`
      );
    }

    const model = AGENT_MODELS[agentName];
    if (model === null) {
      throw new Error(`Agent ${agentName} uses no LLM — call the API directly`);
    }
    if (!model) {
      throw new Error(`Unknown agent: ${agentName}`);
    }

    const body: Record<string, unknown> = {
      model,
      messages,
      temperature: AGENT_TEMPS[agentName] ?? 0.3,
      max_tokens: AGENT_MAX_TOKENS[agentName] ?? 2000,
    };

    if (useJson) {
      body.response_format = { type: "json_object" };
    }

    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.VERCEL_URL
          ? `https://${process.env.VERCEL_URL}`
          : "http://localhost:3000",
        "X-Title": "Research Excavator",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(90000), // 90s for reasoning models like R1
    });

    if (!res.ok) {
      const errorBody = await res.text();
      console.error(`[OpenRouter] ${agentName} (${model}) failed (${res.status}):`, errorBody);
      throw new Error(`OpenRouter ${agentName} call failed: ${res.status} — ${errorBody.slice(0, 200)}`);
    }

    const data = await res.json();
    const content = data.choices?.[0]?.message?.content || "{}";

    if (useJson) {
      // DeepSeek R1 wraps output in <think>...</think> tags — strip them
      let cleaned = content;
      // Remove <think> blocks
      cleaned = cleaned.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
      // Extract JSON from potential markdown code fences
      const jsonMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/);
      const jsonStr = jsonMatch ? jsonMatch[1].trim() : cleaned.trim();
      try {
        return JSON.parse(jsonStr) as T;
      } catch (e) {
        console.error(`[OpenRouter] ${agentName} JSON parse failed. Raw (first 500):`, jsonStr.slice(0, 500));
        // Last resort: try to find any JSON object in the response
        const objectMatch = jsonStr.match(/\{[\s\S]*\}/);
        if (objectMatch) {
          try {
            return JSON.parse(objectMatch[0]) as T;
          } catch {
            // give up
          }
        }
        throw new Error(`Failed to parse ${agentName} response as JSON`);
      }
    }

    return content as unknown as T;
  });
}
