import Groq from "groq-sdk";
import { withCache } from "../cache";

export const groq = new Groq({ apiKey: process.env.GROQ_API_KEY || "" });

export async function callAgent<T>(
  agentName: string,
  cacheKey: string,
  systemPrompt: string,
  userPrompt: string,
  responseFormat: { type: "json_object" } | null = { type: "json_object" }
): Promise<T> {
  const fullCacheKey = `agent:${agentName}:${cacheKey}`;
  return withCache(fullCacheKey, async () => {
    if (!process.env.GROQ_API_KEY) {
      throw new Error("GROQ_API_KEY is not set");
    }

    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      response_format: responseFormat ? responseFormat : undefined,
      temperature: 0.1, // Low temp for more deterministic extraction
      max_tokens: 1000,
    });

    const content = completion.choices[0]?.message?.content || "{}";
    return JSON.parse(content) as T;
  });
}
