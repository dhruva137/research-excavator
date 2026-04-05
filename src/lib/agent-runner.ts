/* ────────────────────────────────────────────────────────
 *  MASTER AGENT RUNNER — V6.1 Dual-Mode Pipeline
 *  Handles multi-model fallbacks, JSON repair, and timeouts.
 *  Model IDs verified against OpenRouter free tier April 2026.
 * ──────────────────────────────────────────────────────── */

import { withCache } from "./cache";

// ─── MODEL FALLBACK CHAINS ──────────────────────────────
// ONLY models confirmed available on OpenRouter free tier.
// Each chain uses provider diversity to survive rate-limits.
export const MODEL_CHAINS: Record<string, string[]> = {
  fetcher: [
    "meta-llama/llama-3.2-3b-instruct:free",
    "mistralai/mistral-7b-instruct:free",
    "meta-llama/llama-3.1-8b-instruct:free",
    "google/gemma-3-4b-it:free",
  ],
  parser: [
    "google/gemma-3-27b-it:free",
    "meta-llama/llama-3.3-70b-instruct:free",
    "nousresearch/hermes-3-llama-3.1-405b:free",
    "mistralai/mistral-7b-instruct:free",
  ],
  citationMapper: [
    "deepseek/deepseek-chat:free",
    "meta-llama/llama-3.3-70b-instruct:free",
    "nousresearch/hermes-3-llama-3.1-405b:free",
    "google/gemma-3-27b-it:free",
  ],
  fieldAnalyzer: [
    "mistralai/mistral-7b-instruct:free",
    "meta-llama/llama-3.2-3b-instruct:free",
    "google/gemma-3-4b-it:free",
    "meta-llama/llama-3.1-8b-instruct:free",
  ],
  gapHunter: [
    "google/gemma-3-27b-it:free",
    "meta-llama/llama-3.3-70b-instruct:free",
    "nousresearch/hermes-3-llama-3.1-405b:free",
    "deepseek/deepseek-chat:free",
  ],
  noveltyScorer: [
    "deepseek/deepseek-chat:free",
    "meta-llama/llama-3.3-70b-instruct:free",
    "google/gemma-3-27b-it:free",
    "nousresearch/hermes-3-llama-3.1-405b:free",
  ],
  difficultyModeler: [
    "google/gemma-3-27b-it:free",
    "meta-llama/llama-3.3-70b-instruct:free",
    "nousresearch/hermes-3-llama-3.1-405b:free",
    "deepseek/deepseek-chat:free",
  ],
  buildPlanner: [
    "meta-llama/llama-3.3-70b-instruct:free",
    "nousresearch/hermes-3-llama-3.1-405b:free",
    "google/gemma-3-27b-it:free",
    "deepseek/deepseek-chat:free",
  ],
  repoSpecifier: [
    "meta-llama/llama-3.3-70b-instruct:free",
    "nousresearch/hermes-3-llama-3.1-405b:free",
    "google/gemma-3-27b-it:free",
    "deepseek/deepseek-chat:free",
  ],
  synthesizer: [
    "meta-llama/llama-3.3-70b-instruct:free",
    "nousresearch/hermes-3-llama-3.1-405b:free",
    "google/gemma-3-27b-it:free",
    "deepseek/deepseek-chat:free",
  ],
};

// ─── JSON REPAIR ──────────────────────────────────────────

export function repairJSON(raw: string): any {
  if (!raw || typeof raw !== "string") return null;

  let text = raw.trim();

  // Strip <think> blocks from DeepSeek R1
  text = text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();

  // Strip markdown code fences
  text = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");

  // Strip leading/trailing non-JSON characters
  const firstBrace = text.search(/[\[{]/);
  const lastBrace = Math.max(text.lastIndexOf("}"), text.lastIndexOf("]"));
  if (firstBrace > 0) text = text.slice(firstBrace);
  if (lastBrace < text.length - 1 && lastBrace !== -1) text = text.slice(0, lastBrace + 1);

  // Fix trailing commas
  text = text.replace(/,\s*([\]}])/g, "$1");

  // Fix single quotes wrapping values
  text = text.replace(/:\s*'([^']*)'/g, ': "$1"');

  // Fix unquoted keys
  text = text.replace(/([{,]\s*)([a-zA-Z_][a-zA-Z0-9_]*)\s*:/g, '$1"$2":');

  // Fix newlines inside string values
  text = text.replace(/"((?:[^"\\]|\\.)*)"/g, (match) =>
    match.replace(/\n/g, "\\n").replace(/\r/g, "\\r")
  );

  try {
    return JSON.parse(text);
  } catch {
    const match = text.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
    if (match) {
      try {
        return JSON.parse(match[0]);
      } catch {
        return null;
      }
    }
    return null;
  }
}

// ─── TIMEOUT ───────────────────────────────────────────────

function withTimeout<T>(promise: Promise<T>, ms: number, agentName: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(
        () => reject(new Error(`TIMEOUT:${agentName} exceeded ${ms}ms`)),
        ms
      )
    ),
  ]);
}

// ─── CALL MODEL ─────────────────────────────────────────────

async function callModel({ model, messages, temperature = 0.3, maxTokens = 2000 }: any) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey || apiKey.trim().length === 0 || apiKey === "sk-or-v1-your-key-here") {
    throw new Error(
      `OPENROUTER_API_KEY is not configured. Current value: ${apiKey ? `"${apiKey.slice(0, 8)}..."` : "undefined/empty"}. ` +
      `Set it in Vercel Dashboard → Project Settings → Environment Variables. ` +
      `Get a free key at https://openrouter.ai/keys`
    );
  }

  console.log(`[callModel] Using OpenRouter key: ${apiKey.slice(0, 12)}... (len=${apiKey.length}) for model: ${model}`);

  // Ensure the word 'json' is present in messages for Qwen/Alibaba compatibility
  const updatedMessages = messages.map((m: any) => ({ ...m }));
  const lastMsg = updatedMessages[updatedMessages.length - 1];
  if (!lastMsg.content.toLowerCase().includes("json")) {
    lastMsg.content += "\n\nRespond ONLY with valid JSON. No markdown, no explanation.";
  }

  const makeRequest = async (useJsonFormat: boolean) => {
    return fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "https://research-excavator.vercel.app",
        "X-Title": "Research Excavator",
      },
      body: JSON.stringify({
        model,
        messages: updatedMessages,
        temperature,
        max_tokens: maxTokens,
        ...(useJsonFormat ? { response_format: { type: "json_object" } } : {}),
      }),
    });
  };

  // Try with strict JSON format first
  let response = await makeRequest(true);

  // If model rejects json_object format, retry without it
  if (!response.ok) {
    const errorText = await response.clone().text();
    if (
      errorText.includes("json_object") ||
      errorText.includes("InvalidParameter") ||
      errorText.includes("response_format")
    ) {
      console.warn(`[runner] ${model} rejected json_object, retrying free-form...`);
      response = await makeRequest(false);
    }
  }

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`HTTP_${response.status}:${model}:${errorBody.slice(0, 200)}`);
  }

  const data = await response.json();
  if (data.error) throw new Error(`MODEL_ERROR:${model}:${data.error.message}`);

  const raw = data.choices?.[0]?.message?.content;
  if (!raw) throw new Error(`EMPTY_RESPONSE:${model}`);

  return raw;
}

// ─── RUN AGENT ──────────────────────────────────────────────

export async function runAgent<T>(
  agentName: string,
  cacheKey: string,
  messages: any[],
  options: any = {}
): Promise<T> {
  const {
    temperature = 0.3,
    maxTokens = 2000,
    timeoutMs = 45000,
    returnNullOnFailure = false,
  } = options;

  const fullCacheKey = `or11:${agentName}:${cacheKey}`;

  return withCache(fullCacheKey, async () => {
    const chain = MODEL_CHAINS[agentName];
    if (!chain) throw new Error(`Unknown agent: ${agentName}`);

    const errors: any[] = [];

    for (let i = 0; i < chain.length; i++) {
      const model = chain[i];
      try {
        console.log(`[${agentName}] attempt ${i + 1}/${chain.length} → ${model}`);
        const raw = await withTimeout(
          callModel({ model, messages, temperature, maxTokens }),
          timeoutMs,
          agentName
        );

        const parsed = repairJSON(raw);
        if (!parsed) throw new Error(`JSON_PARSE_FAILED:${model}`);

        return parsed as T;
      } catch (err: any) {
        errors.push({ model, error: err.message });
        console.warn(`[${agentName}] ${model} failed: ${err.message?.slice(0, 120)}`);

        // On rate limit, wait 5s before trying next model
        if (err.message.includes("429") || err.message.includes("rate")) {
          await new Promise((r) => setTimeout(r, 5000));
        }

        if (i === chain.length - 1) {
          if (returnNullOnFailure) return null as unknown as T;
          throw new Error(
            `[${agentName}] ALL MODELS FAILED: ${errors.map((e) => `${e.model}: ${e.error.slice(0, 80)}`).join(" | ")}`
          );
        }
      }
    }
    return null as unknown as T;
  }, 3600 * 24);
}

// ─── PARALLEL ──────────────────────────────────────────────

export async function runAgentsInParallel(configs: any[]): Promise<Record<string, any>> {
  const results = await Promise.allSettled(
    configs.map((c) =>
      runAgent(c.name, c.cacheKey, c.messages, {
        ...c.options,
        returnNullOnFailure: true,
      })
    )
  );

  const output: Record<string, any> = {};
  configs.forEach((c, i) => {
    output[c.name] =
      results[i].status === "fulfilled" ? (results[i] as any).value : null;
  });
  return output;
}

// ─── SAFE CONTEXT ──────────────────────────────────────────

export function safeContext(data: any, agentName: string = "unknown"): string {
  if (!data) return `[${agentName} output unavailable]`;
  try {
    return JSON.stringify(data, null, 2);
  } catch {
    return `[${agentName} serialization failed]`;
  }
}
