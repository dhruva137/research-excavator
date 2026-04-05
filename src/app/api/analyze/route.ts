/* ────────────────────────────────────────────────────────
 *  /api/analyze — V6.2 Dual-Mode Pipeline Orchestrator
 *  Fast Mode: Fetcher (API) + ONE single-shot LLM call (~15s)
 *  Deep Mode: 11 agents, full pipeline (BETA)
 * ──────────────────────────────────────────────────────── */

import { NextRequest } from "next/server";
import { runFetcher } from "@/lib/agents/fetcher";
import { runParser } from "@/lib/agents/parser";
import { runGapHunter } from "@/lib/agents/gapHunter";
import { runGitHubGrounder } from "@/lib/agents/githubGrounder";
import { runNoveltyScorer } from "@/lib/agents/noveltyScorer";
import { runDifficultyModeler } from "@/lib/agents/difficultyModeler";
import { runBuildPlanner } from "@/lib/agents/buildPlanner";
import { runRepoSpecifier } from "@/lib/agents/repoSpecifier";
import { runSynthesizer } from "@/lib/agents/synthesizer";
import { runCitationMapper } from "@/lib/agents/citationMapper";
import { runFieldAnalyzer } from "@/lib/agents/fieldAnalyzer";
import { runFastAnalysis } from "@/lib/agents/fastAnalyzer";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(req: NextRequest) {
  const encoder = new TextEncoder();

  // 1. Check for API Keys early with specific messages
  const hasGroqKey = !!process.env.GROQ_API_KEY && process.env.GROQ_API_KEY !== "gsk_your-key-here";
  const hasOpenRouterKey = !!process.env.OPENROUTER_API_KEY && process.env.OPENROUTER_API_KEY !== "sk-or-v1-your-key-here";

  console.log(`[analyze] API Keys: GROQ=${hasGroqKey ? `present (${process.env.GROQ_API_KEY?.slice(0, 8)}...)` : "MISSING"}, OPENROUTER=${hasOpenRouterKey ? `present (${process.env.OPENROUTER_API_KEY?.slice(0, 8)}...)` : "MISSING"}`);

  if (!hasGroqKey && !hasOpenRouterKey) {
    return new Response(JSON.stringify({ 
      event: "fatal_error", 
      error: "Both GROQ_API_KEY and OPENROUTER_API_KEY are missing. " +
             "Add them in Vercel → Project Settings → Environment Variables. " +
             "Groq: https://console.groq.com/keys | OpenRouter: https://openrouter.ai/keys" 
    }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  let body;
  try {
    body = await req.json();
  } catch (e) {
    return new Response(JSON.stringify({ event: "fatal_error", error: "Invalid JSON payload" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const { paper, url, mode = "fast" } = body;

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: any) => {
        try {
          controller.enqueue(encoder.encode(JSON.stringify({ event, ...data }) + "\n"));
        } catch (e) { /* Controller may be closed */ }
      };

      const all: any = {};

      try {
        // ═══════════════════════════════════════════════════════
        // Agent 1: Fetcher — Pure API, no LLM (~1-2s)
        // ═══════════════════════════════════════════════════════
        send("agent_start", { agent: "fetcher" });
        all.fetcher = await runFetcher(url || paper?.paperId, paper);
        send("agent_done", { agent: "fetcher", result: all.fetcher });

        if (!all.fetcher?.title) {
          throw new Error("Fetcher returned no paper data. Check the URL/ID.");
        }

        // ═══════════════════════════════════════════════════════
        // FAST MODE: Single-shot LLM call (~15s total)
        // ═══════════════════════════════════════════════════════
        if (mode === "fast") {
          // Show all fast agents as running simultaneously
          send("agent_start", { agent: "parser" });
          send("agent_start", { agent: "gapHunter" });
          send("agent_start", { agent: "buildPlanner" });
          send("agent_start", { agent: "synthesizer" });

          const fastResult = await runFastAnalysis(all.fetcher);

          // Unpack the single response into individual agent results
          all.parser = fastResult.parser || {};
          all.gapHunter = fastResult.gapHunter || { gaps: [] };
          all.buildPlanner = fastResult.buildPlanner || { plans: [] };
          all.synthesizer = fastResult.synthesizer || {};

          // Stream them as completed in rapid succession
          send("agent_done", { agent: "parser", result: all.parser });
          send("agent_done", { agent: "gapHunter", result: all.gapHunter });
          send("agent_done", { agent: "buildPlanner", result: all.buildPlanner });
          send("agent_done", { agent: "synthesizer", result: all.synthesizer });

          send("complete", { analysis: all });
          return;
        }

        // ═══════════════════════════════════════════════════════
        // DEEP MODE: Full 11-agent pipeline (BETA)
        // ═══════════════════════════════════════════════════════

        // Agent 2: Parser
        send("agent_start", { agent: "parser" });
        all.parser = await runParser(all.fetcher);
        send("agent_done", { agent: "parser", result: all.parser });

        // Agents 3+4: Citation Mapper + Field Analyzer (parallel)
        send("agent_start", { agent: "citationMapper" });
        send("agent_start", { agent: "fieldAnalyzer" });
        const [citeRes, fieldRes] = await Promise.allSettled([
          runCitationMapper(all.fetcher),
          runFieldAnalyzer(all.fetcher),
        ]);
        all.citationMapper = citeRes.status === "fulfilled" ? citeRes.value : null;
        all.fieldAnalyzer = fieldRes.status === "fulfilled" ? fieldRes.value : null;
        send("agent_done", { agent: "citationMapper", result: all.citationMapper });
        send("agent_done", { agent: "fieldAnalyzer", result: all.fieldAnalyzer });

        // Agent 5: Gap Hunter
        send("agent_start", { agent: "gapHunter" });
        all.gapHunter = await runGapHunter(
          all.parser,
          all.citationMapper || null,
          all.fieldAnalyzer || null
        );
        send("agent_done", { agent: "gapHunter", result: all.gapHunter });

        const gaps = all.gapHunter?.gaps || [];

        // Agents 6+7+8: GitHub + Novelty + Difficulty (individual try/catch)
        if (gaps.length > 0) {
          send("agent_start", { agent: "githubGrounder" });
          try {
            all.githubGrounder = await runGitHubGrounder(gaps, all.parser?.proposed_method?.name || "gap");
          } catch { all.githubGrounder = null; }
          send("agent_done", { agent: "githubGrounder", result: all.githubGrounder });

          send("agent_start", { agent: "noveltyScorer" });
          try {
            all.noveltyScorer = await runNoveltyScorer(gaps, all.githubGrounder, all.fieldAnalyzer);
          } catch { all.noveltyScorer = null; }
          send("agent_done", { agent: "noveltyScorer", result: all.noveltyScorer });

          send("agent_start", { agent: "difficultyModeler" });
          try {
            all.difficultyModeler = await runDifficultyModeler(gaps, all.parser);
          } catch { all.difficultyModeler = null; }
          send("agent_done", { agent: "difficultyModeler", result: all.difficultyModeler });
        }

        // Agent 9: Build Planner
        if (gaps.length > 0) {
          send("agent_start", { agent: "buildPlanner" });
          const gapsToPlan = all.noveltyScorer?.scored_gaps || gaps;
          const diffModels = all.difficultyModeler?.models || [];
          all.buildPlanner = await runBuildPlanner(gapsToPlan, diffModels);
          send("agent_done", { agent: "buildPlanner", result: all.buildPlanner });
        }

        // Agent 10: Repo Specifier
        if (all.buildPlanner?.plans?.[0]) {
          send("agent_start", { agent: "repoSpecifier" });
          try {
            all.repoSpecifier = await runRepoSpecifier(all.buildPlanner.plans[0], all.fetcher);
          } catch { all.repoSpecifier = null; }
          send("agent_done", { agent: "repoSpecifier", result: all.repoSpecifier });
        }

        // Agent 11: Synthesizer
        send("agent_start", { agent: "synthesizer" });
        all.synthesizer = await runSynthesizer(all);
        send("agent_done", { agent: "synthesizer", result: all.synthesizer });

        send("complete", { analysis: all });
      } catch (err: any) {
        console.error("Pipeline Failure:", err);
        send("fatal_error", { error: err.message });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson",
      "Cache-Control": "no-cache",
    },
  });
}
