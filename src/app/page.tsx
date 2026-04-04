"use client";

import { useState, useEffect } from "react";
import HeroSection from "@/components/HeroSection";
import InputPanel from "@/components/InputPanel";
import ProgressiveAnalysis from "@/components/ProgressiveAnalysis";
import StatusLog from "@/components/StatusLog";
import { CitationGraph } from "@/components/CitationGraph";
import GapDensityMap from "@/components/GapDensityMap";
import PaperDNA from "@/components/PaperDNA";
import TrendingPapers from "@/components/TrendingPapers";
import HistoryPanel from "@/components/HistoryPanel";
import { Paper } from "@/types/paper";
import { useAnalysisStream } from "@/hooks/useAnalysisStream";
import { useHistory } from "@/hooks/useHistory";
import { exportToMarkdown, downloadMarkdown } from "@/lib/exportMarkdown";

export default function Home() {
  const [logs, setLogs] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState("");
  const [paper, setPaper] = useState<Paper | null>(null);
  const [mode, setMode] = useState<"fast" | "deep">("fast");
  const [clusteredNodes, setClusteredNodes] = useState<any[]>([]);
  const { state: analysisState, startAnalysis, resetAnalysis } = useAnalysisStream();
  const [showGraph, setShowGraph] = useState(false);
  const [showDNA, setShowDNA] = useState(false);
  const [forcedUrl, setForcedUrl] = useState<string | undefined>(undefined);
  const { history, addEntry, clearHistory } = useHistory();

  const [view, setView] = useState<"landing" | "analysis">("landing");

  const addLog = (msg: string) => setLogs((prev) => [...prev, msg]);

  const handlePaperDetected = (detectedPaper: Paper, selectedMode: "fast" | "deep") => {
    setPaper(detectedPaper);
    setMode(selectedMode);
    setView("analysis");
    startAnalysis(detectedPaper, selectedMode);

    // Add to history
    addEntry({
      id: detectedPaper.paperId,
      title: detectedPaper.title,
      authors: (detectedPaper.authors || []).map((a: any) => a.name || a),
      year: detectedPaper.year,
      venue: detectedPaper.venue || "",
      citationCount: detectedPaper.citationCount || 0,
      mode: selectedMode,
    });
  };

  const handleReset = () => {
    setPaper(null);
    resetAnalysis();
    setLogs([]);
    setErrorMsg("");
    setShowGraph(false);
    setShowDNA(false);
    setForcedUrl(undefined);
    setView("landing");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleTrendingClick = (url: string) => {
    setForcedUrl(url + "?t=" + Date.now()); // Add bypass cache/trigger
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleHistoryClick = (id: string) => {
    setForcedUrl(id + "?t=" + Date.now()); // Add bypass cache/trigger
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleExport = () => {
    if (!analysisState.agents.synthesizer?.result && !analysisState.agents.parser?.result) return;
    const fullAnalysis = {
      parser: analysisState.agents.parser?.result,
      gapHunter: analysisState.agents.gapHunter?.result,
      buildPlanner: analysisState.agents.buildPlanner?.result,
      synthesizer: analysisState.agents.synthesizer?.result,
    };
    const md = exportToMarkdown(fullAnalysis, paper);
    const safeName = (paper?.title || "analysis").replace(/[^a-zA-Z0-9]/g, "_").slice(0, 40);
    downloadMarkdown(md, `excavator_${safeName}.md`);
  };

  // Update history score when synthesizer completes
  useEffect(() => {
    if (analysisState.agents.synthesizer.status === "done" && paper) {
      const score = analysisState.agents.synthesizer.result?.paper_intelligence_score?.total;
      if (score) {
        addEntry({
          id: paper.paperId,
          title: paper.title,
          authors: (paper.authors || []).map((a: any) => a.name || a),
          year: paper.year,
          venue: paper.venue || "",
          citationCount: paper.citationCount || 0,
          mode,
          score,
        });
      }
      setShowDNA(true);
      setShowGraph(true);
    }
  }, [analysisState.agents.synthesizer.status, paper, mode, addEntry]);

  // Intersection Observer for section-reveal animations
  useEffect(() => {
    if (view !== "landing") return;
    const timer = setTimeout(() => {
      const els = document.querySelectorAll(".section-reveal");
      const obs = new IntersectionObserver(
        (entries) =>
          entries.forEach((e) => {
            if (e.isIntersecting) {
              e.target.classList.add("is-visible");
              obs.unobserve(e.target);
            }
          }),
        { threshold: 0.1 }
      );
      els.forEach((el) => obs.observe(el));
      return () => obs.disconnect();
    }, 100);
    return () => clearTimeout(timer);
  }, [view]);

  // ═══════════════════════════════════════════════════
  // LANDING VIEW
  // ═══════════════════════════════════════════════════
  if (view === "landing") {
    return (
      <main className="flex min-h-screen flex-col items-center w-full font-sans text-ink relative">
        {/* Hero */}
        <section className="relative w-full min-h-screen flex flex-col items-center justify-center text-center overflow-hidden px-4">
          <HeroSection />
          <div className="relative z-10 w-full space-y-6 mt-8">
            <InputPanel
              onPaperDetected={handlePaperDetected}
              addLog={addLog}
              clearLogs={() => setLogs([])}
              onError={(msg) => setErrorMsg(msg)}
              forceAnalyzeUrl={forcedUrl}
              isStreaming={analysisState.isStreaming}
            />
            {errorMsg && (
              <div className="w-full max-w-3xl mx-auto p-4 border border-[var(--color-red)] text-[var(--color-red)] text-sm font-mono animate-slide-up-fade text-center">
                ERROR: {errorMsg}
              </div>
            )}
            {logs.length > 0 && !paper && !errorMsg && <StatusLog logs={logs} />}
          </div>
        </section>

        {/* History Section */}
        {history.length > 0 && (
          <section className="w-full max-w-5xl mx-auto px-6 py-8 section-reveal">
            <HistoryPanel
              history={history}
              onAnalyze={handleHistoryClick}
              onClear={clearHistory}
            />
          </section>
        )}

        {/* How It Works */}
        <section className="w-full max-w-5xl mx-auto px-6 py-24 section-reveal">
          <div className="text-center mb-16">
            <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[var(--color-amber)] mb-3">
              HOW IT WORKS
            </p>
            <h2 className="font-serif italic text-3xl md:text-4xl text-ink">
              From paper to product in seconds
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { num: "01", title: "Paste", desc: "Drop any arXiv URL, DOI, or Semantic Scholar link. Our system fetches metadata, abstract, and citation data instantly." },
              { num: "02", title: "Analyze", desc: "AI agents dissect the paper \u2014 extracting claims, mapping citations, hunting unbuilt gaps, and scoring novelty against real GitHub data." },
              { num: "03", title: "Build", desc: "Get actionable build plans with tech stacks, milestones, and even the first line of code. Export as Markdown or share." },
            ].map((step) => (
              <div key={step.num} className="group relative p-6 border border-ink-faint/20 hover:border-[var(--color-amber)]/50 transition-all duration-300 hover:bg-[var(--color-bg2)]/5">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-full border border-[var(--color-amber)]/30 flex items-center justify-center text-xs font-mono text-[var(--color-amber)] group-hover:bg-[var(--color-amber)]/10 transition-all">
                    {step.num}
                  </div>
                  <h3 className="text-lg font-bold text-ink">{step.title}</h3>
                </div>
                <p className="text-sm text-ink-muted leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Intelligence Stack */}
        <section className="w-full max-w-5xl mx-auto px-6 py-16 section-reveal">
          <div className="text-center mb-12">
            <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[var(--color-amber)] mb-3">
              INTELLIGENCE STACK
            </p>
            <h2 className="font-serif italic text-3xl md:text-4xl text-ink mb-2">
              Two modes. Zero compromises.
            </h2>
            <p className="text-ink-muted text-sm max-w-xl mx-auto">
              Choose speed or depth. Rapid Scan uses Groq for sub-5s inference. Deep Analysis unleashes the full 11-agent pipeline.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Rapid Scan Card */}
            <div className="relative p-10 border border-white/5 bg-[#030712] overflow-hidden group hover:border-green-500/40 transition-all duration-500 shadow-2xl shadow-green-500/5">
              <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-green-400 to-transparent opacity-0 group-hover:opacity-60 transition-opacity" />
              <div className="absolute -right-20 -top-20 w-40 h-40 bg-green-500/10 rounded-full blur-[80px] group-hover:bg-green-500/20 transition-all duration-700" />
              
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-12 border border-green-500/20 bg-green-500/5 flex items-center justify-center text-green-400 font-mono text-sm font-bold tracking-tighter">
                  FS
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white tracking-tight">Rapid Scan</h3>
                  <span className="font-mono text-[10px] text-green-400 uppercase tracking-[0.2em] flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" /> PROD-READY
                  </span>
                </div>
              </div>
              <p className="text-sm text-gray-400 leading-relaxed mb-6 font-medium">
                Velocity-charged single-shot analysis. One neural pass produces complete gap intelligence in 3-5 seconds.
              </p>
              <div className="flex flex-wrap gap-2">
                {["Parser", "Gap Hunter", "Build Planner", "Synthesizer"].map((a) => (
                  <span key={a} className="font-mono text-[9px] px-2.5 py-1.5 border border-white/5 bg-white/5 text-gray-300 uppercase tracking-wider">{a}</span>
                ))}
              </div>
            </div>

            {/* Deep Analysis Card */}
            <div className="relative p-10 border border-white/5 bg-[#080705] overflow-hidden group hover:border-[var(--color-amber)]/40 transition-all duration-500 shadow-2xl shadow-[var(--color-amber)]/5">
              <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-[var(--color-amber)] to-transparent opacity-0 group-hover:opacity-60 transition-opacity" />
              <div className="absolute -right-20 -top-20 w-40 h-40 bg-[var(--color-amber)]/5 rounded-full blur-[80px] group-hover:bg-[var(--color-amber)]/10 transition-all duration-700" />

              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-12 border border-[var(--color-amber)]/20 bg-[var(--color-amber)]/5 flex items-center justify-center text-[var(--color-amber)] font-mono text-sm font-bold tracking-tighter">
                  DP
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white tracking-tight">Deep Analysis</h3>
                  <span className="font-mono text-[10px] text-[var(--color-amber)] uppercase tracking-[0.2em] flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-amber)] animate-pulse" /> RESEARCH-BETA
                  </span>
                </div>
              </div>
              <p className="text-sm text-gray-400 leading-relaxed mb-6 font-medium">
                Precision-engineered swarm processing. 11 specialized agents coordinate to map citation lineages and code novelty.
              </p>
              <div className="flex flex-wrap gap-2">
                {["FETCH", "PARSE", "CITE", "FIELD", "GAP", "CODE", "SCORE", "PLAN", "REPO", "SYNTH"].map((a) => (
                  <span key={a} className="font-mono text-[9px] px-2.5 py-1.5 border border-white/5 bg-white/5 text-gray-300 uppercase tracking-wider">{a}</span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Roadmap / Future Section */}
        <section className="w-full max-w-5xl mx-auto px-6 py-32 section-reveal border-t border-white/5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[var(--color-amber)] mb-4">
                RESEARCH ROADMAP 2026
              </p>
              <h2 className="font-serif italic text-4xl md:text-6xl text-white mb-8 tracking-tight">
                Beyond excavation.
              </h2>
              <p className="text-gray-400 text-xl leading-relaxed mb-10 font-medium opacity-90">
                EXCAVATOR is maturing into a complete research-to-repo ecosystem. We're engineering the boundary between academic theory and production release.
              </p>
              <div className="space-y-6">
                {[
                  { title: "Autonomous Refactoring", desc: "Automated neural conversion of paper methods into production-ready Rust/Python code bases." },
                  { title: "Universal Logic Proving", desc: "Visualizing proofs and logic structures as verifiable, interactive symbolic graphs." },
                  { title: "Synthetic Hypothesis Synthesis", desc: "AI-driven cross-pollination of disparate research fields to identify hidden breakthroughs." }
                ].map(item => (
                  <div key={item.title} className="flex gap-6 group">
                    <div className="mt-2 w-2 h-2 rounded-full bg-[var(--color-amber)] shrink-0 shadow-[0_0_10px_var(--color-amber)] group-hover:scale-125 transition-transform" />
                    <div>
                      <h4 className="text-lg font-bold text-white mb-1 tracking-tight">{item.title}</h4>
                      <p className="text-sm text-gray-400 leading-snug">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="relative group p-1 bg-gradient-to-br from-white/10 to-transparent rounded-2xl overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-amber-500/20 to-green-500/10 opacity-30 group-hover:opacity-60 transition-opacity duration-1000" />
              <div className="aspect-[4/3] bg-[#020617] rounded-[14px] border border-white/10 flex flex-col items-center justify-center p-12 gap-8 relative overflow-hidden">
                {/* Abstract Data Viz Decoration */}
                <div className="absolute inset-0 flex items-center justify-center opacity-10">
                  <div className="w-full h-[1px] bg-white absolute top-1/4" />
                  <div className="w-full h-[1px] bg-white absolute top-2/4" />
                  <div className="w-full h-[1px] bg-white absolute top-3/4" />
                  <div className="h-full w-[1px] bg-white absolute left-1/4" />
                  <div className="h-full w-[1px] bg-white absolute left-2/4" />
                  <div className="h-full w-[1px] bg-white absolute left-3/4" />
                </div>

                <div className="flex items-center justify-center gap-3">
                  {[0, 1, 2, 3, 4].map(i => (
                    <div 
                      key={i}
                      className="w-1.5 bg-gradient-to-t from-[var(--color-amber)] to-green-400 rounded-full animate-bounce" 
                      style={{ 
                        height: `${30 + (i * 20) % 50}px`,
                        animationDelay: `${i * 0.1}s`,
                        animationDuration: '1.2s'
                      }} 
                    />
                  ))}
                </div>
                <div className="text-center z-10">
                  <p className="font-mono text-[11px] uppercase tracking-[0.4em] text-white/50 font-black mb-1">
                    EXCAVATOR ENGINE v8
                  </p>
                  <p className="font-mono text-[9px] text-[var(--color-amber)] tracking-widest animate-pulse">
                    AUTONOMOUS SYNTHESIS ACTIVE
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Trending Papers */}
        <section className="w-full max-w-5xl mx-auto px-6 py-16 section-reveal">
          <TrendingPapers onAnalyze={handleTrendingClick} />
        </section>

        {/* Stats Strip */}
        <section className="w-full max-w-5xl mx-auto px-6 py-16 section-reveal">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            {[
              { num: "11", label: "AI Agents", sub: "Specialized models" },
              { num: "0", label: "Hallucinated Scores", sub: "GitHub-grounded" },
              { num: "$0", label: "API Cost", sub: "100% free tier" },
              { num: "5D", label: "Scoring", sub: "Novelty / Impact / Build / Time / Def" },
            ].map((s) => (
              <div key={s.label} className="p-6 border border-ink-faint/10 hover:border-[var(--color-amber)]/30 transition-all">
                <p className="font-serif text-4xl font-bold text-[var(--color-amber)]">{s.num}</p>
                <p className="font-mono text-[10px] uppercase tracking-wider text-ink mt-1">{s.label}</p>
                <p className="text-[9px] text-ink-muted mt-0.5">{s.sub}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Footer */}
        <footer className="w-full max-w-5xl mx-auto mt-8 text-center font-mono text-xs text-ink-muted pb-12 space-y-4 px-6">
          <div className="border-t border-ink-faint/10 pt-8">
            <div className="flex items-center justify-center gap-3 mb-2">
              <span className="font-bold text-ink text-sm tracking-tight">EXCAVATOR</span>
              <span className="text-[var(--color-amber)] opacity-60">/</span>
              <span className="text-[9px] uppercase tracking-widest opacity-50">V7</span>
            </div>
            <p className="text-[10px] leading-relaxed opacity-50 max-w-lg mx-auto">
              Powered by Groq / OpenRouter / Semantic Scholar / GitHub API
            </p>
          </div>
          <a
            href="https://github.com/dhruva137/research-excavator"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[var(--color-amber)] transition-colors text-[10px]"
          >
            Open Source on GitHub
          </a>
        </footer>
      </main>
    );
  }

  // ═══════════════════════════════════════════════════
  // ANALYSIS VIEW
  // ═══════════════════════════════════════════════════
  return (
    <main className="flex min-h-screen flex-col items-center w-full max-w-5xl mx-auto py-8 md:py-12 font-sans text-ink animate-slide-up-fade">
      {/* Header bar */}
      <div className="w-full flex items-center justify-between px-4 mb-8">
        <button
          onClick={handleReset}
          className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-ink-muted hover:text-[var(--color-amber)] transition-colors"
        >
          <span className="text-lg">&larr;</span> Back
        </button>
        <div className="text-center">
          <span className="font-bold text-ink text-sm tracking-tight">EXCAVATOR</span>
          <span className="font-mono text-[9px] text-[var(--color-amber)] ml-2 uppercase">
            {mode === "fast" ? "Rapid Scan" : "Deep Analysis"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {(analysisState.agents.synthesizer.status === "done" || analysisState.agents.parser.status === "done") && (
            <button
              onClick={handleExport}
              className="font-mono text-[9px] uppercase tracking-wider border border-ink-faint/30 px-3 py-1.5 hover:border-[var(--color-amber)] hover:text-[var(--color-amber)] transition-all"
            >
              Export .md
            </button>
          )}
        </div>
      </div>

      {/* Analysis Content */}
      <div className="w-full space-y-4 px-4">
        <ProgressiveAnalysis paper={paper!} state={analysisState} onReset={handleReset} />

        {/* Paper DNA Lineage */}
        {paper?.paperId && showDNA && (
          <div className="w-full max-w-4xl mx-auto mt-6 animate-slide-up-fade">
            <PaperDNA paperId={paper.paperId} />
          </div>
        )}

        {paper?.paperId && (
          <div className="graph-section w-full max-w-4xl mx-auto mt-4">
            <button
              onClick={() => setShowGraph(!showGraph)}
              className="graph-toggle-btn w-full justify-center sm:w-auto sm:justify-start"
            >
              {showGraph ? "Hide" : "Show"} Citation Graph
              <span className="graph-badge">
                {paper.citationCount?.toLocaleString()} citations
              </span>
            </button>

            {showGraph && (
              <div className="graph-wrapper animate-slide-up-fade mt-8">
                <h2 className="graph-heading">Citation Network Explorer</h2>
                <p className="graph-subheading text-amber">
                  <strong>Rabbit-hole enabled:</strong> Click any node to explore.
                </p>
                <CitationGraph
                  paperId={paper.paperId}
                  onAnalyzeRequest={(id: string) => {
                    handleReset();
                    setForcedUrl(id);
                  }}
                  onClusterData={(nodes) => setClusteredNodes(nodes)}
                  onBatchAnalyze={(ids: string[]) => console.log("Batching", ids)}
                />
                <GapDensityMap nodes={clusteredNodes} />
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
