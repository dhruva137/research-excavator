"use client";

import { useState, useRef, useEffect } from "react";
import HeroSection from "@/components/HeroSection";
import InputPanel from "@/components/InputPanel";
import ProgressiveAnalysis from "@/components/ProgressiveAnalysis";
import StatusLog from "@/components/StatusLog";
import { CitationGraph } from "@/components/CitationGraph";
import GapDensityMap from "@/components/GapDensityMap";
import PaperDNA from "@/components/PaperDNA";
import { Paper } from "@/types/paper";
import { useAnalysisStream } from "@/hooks/useAnalysisStream";

export default function Home() {
  const [logs, setLogs] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState("");
  const [paper, setPaper] = useState<Paper | null>(null);
  const [mode, setMode] = useState<'fast' | 'deep'>("fast");
  const [clusteredNodes, setClusteredNodes] = useState<any[]>([]);
  const { state: analysisState, startAnalysis, resetAnalysis } = useAnalysisStream();
  const [showGraph, setShowGraph] = useState(false);
  const [showDNA, setShowDNA] = useState(false);
  const [forcedUrl, setForcedUrl] = useState<string | undefined>(undefined);
  
  // View state: 'landing' or 'analysis'
  const [view, setView] = useState<'landing' | 'analysis'>('landing');

  const addLog = (msg: string) => setLogs(prev => [...prev, msg]);

  const handlePaperDetected = (detectedPaper: Paper, selectedMode: 'fast' | 'deep') => {
    setPaper(detectedPaper);
    setMode(selectedMode);
    setView('analysis'); // Transition to analysis view
    startAnalysis(detectedPaper, selectedMode);
  };

  const handleReset = () => {
    setPaper(null);
    resetAnalysis();
    setLogs([]);
    setErrorMsg("");
    setShowGraph(false);
    setShowDNA(false);
    setView('landing'); // Back to landing
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Auto-show DNA + graph when synthesizer completes
  useEffect(() => {
    if (analysisState.agents.synthesizer.status === 'done') {
      setShowDNA(true);
      setShowGraph(true);
    }
  }, [analysisState.agents.synthesizer.status]);

  // Intersection Observer for section-reveal animations
  useEffect(() => {
    if (view !== 'landing') return;
    const timer = setTimeout(() => {
      const els = document.querySelectorAll('.section-reveal');
      const obs = new IntersectionObserver(
        (entries) => entries.forEach(e => {
          if (e.isIntersecting) {
            e.target.classList.add('is-visible');
            obs.unobserve(e.target);
          }
        }),
        { threshold: 0.1 }
      );
      els.forEach(el => obs.observe(el));
      return () => obs.disconnect();
    }, 100);
    return () => clearTimeout(timer);
  }, [view]);

  // ═══════════════════════════════════════════════════
  // LANDING VIEW
  // ═══════════════════════════════════════════════════
  if (view === 'landing') {
    return (
      <main className="flex min-h-screen flex-col items-center w-full font-sans text-ink relative">
        {/* ── Hero ── */}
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
              <div className="w-full max-w-3xl mx-auto p-4 border border-[var(--color-red)] text-[var(--color-red)] text-sm font-mono animate-slide-up-fade">
                ERROR: {errorMsg}
              </div>
            )}

            {logs.length > 0 && !paper && !errorMsg && <StatusLog logs={logs} />}
          </div>
        </section>

        {/* ── How It Works ── */}
        <section className="w-full max-w-5xl mx-auto px-6 py-24 section-reveal">
          <div className="text-center mb-16">
            <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[var(--color-amber)] mb-3">HOW IT WORKS</p>
            <h2 className="font-serif italic text-3xl md:text-4xl text-ink">From paper to product in seconds</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                num: "01",
                title: "Paste",
                desc: "Drop any arXiv URL, DOI, or Semantic Scholar link. Our system fetches metadata, abstract, and citation data instantly.",
              },
              {
                num: "02",
                title: "Analyze",
                desc: "AI agents dissect the paper — extracting claims, mapping citations, hunting unbuilt gaps, and scoring novelty against real GitHub data.",
              },
              {
                num: "03",
                title: "Build",
                desc: "Get actionable build plans with tech stacks, milestones, and even the first line of code. Turn research into products.",
              },
            ].map((step) => (
              <div key={step.num} className="group relative p-6 border border-ink-faint/20 hover:border-[var(--color-amber)]/50 transition-all duration-300 hover:bg-[var(--color-amber)]/5">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-8 h-8 rounded-full border border-[var(--color-amber)]/30 flex items-center justify-center text-[10px] font-mono text-[var(--color-amber)]">
                    {step.num}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-ink">{step.title}</h3>
                  </div>
                </div>
                <p className="text-sm text-ink-muted leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── Live Intelligence Stack ── */}
        <section className="w-full max-w-5xl mx-auto px-6 py-16 section-reveal">
          <div className="text-center mb-12">
            <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[var(--color-amber)] mb-3">INTELLIGENCE STACK</p>
            <h2 className="font-serif italic text-3xl md:text-4xl text-ink mb-2">Two modes. Zero compromises.</h2>
            <p className="text-ink-muted text-sm max-w-xl mx-auto">Choose speed or depth. Fast Mode fuses 4 agents into a single neural pass. Deep Mode unleashes the full 11-agent swarm.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Fast Mode Card */}
            <div className="relative p-8 border border-ink-faint/20 bg-[var(--color-bg2)] overflow-hidden group hover:border-[var(--color-amber)]/40 transition-all">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-green-500 via-[var(--color-amber)] to-green-500 opacity-60" />
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 border border-green-500/30 flex items-center justify-center text-green-400 font-mono text-sm">
                  FS
                </div>
                <div>
                  <h3 className="text-lg font-bold text-ink">Fast Access</h3>
                  <span className="font-mono text-[9px] text-green-400 uppercase tracking-wider">● LIVE</span>
                </div>
              </div>
              <p className="text-sm text-ink-muted leading-relaxed mb-4">
                Single-shot neural analysis. One LLM call does it all — parse, gap-hunt, build-plan, and synthesize.
                Results in ~10 seconds.
              </p>
              <div className="flex flex-wrap gap-2">
                {["Parser", "Gap Hunter", "Build Planner", "Synthesizer"].map(a => (
                  <span key={a} className="font-mono text-[8px] px-2 py-1 border border-green-400/30 text-green-400 uppercase">{a}</span>
                ))}
              </div>
            </div>

            {/* Deep Mode Card */}
            <div className="relative p-8 border border-ink-faint/20 bg-[var(--color-bg2)] overflow-hidden group hover:border-[var(--color-amber)]/40 transition-all">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[var(--color-amber)] via-red-400 to-[var(--color-amber)] opacity-60" />
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 border border-[var(--color-amber)]/30 flex items-center justify-center text-[var(--color-amber)] font-mono text-sm">
                  DP
                </div>
                <div>
                  <h3 className="text-lg font-bold text-ink">Deep Excavation</h3>
                  <span className="font-mono text-[9px] text-[var(--color-amber)] uppercase tracking-wider flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-amber)] animate-pulse" /> BETA
                  </span>
                </div>
              </div>
              <p className="text-sm text-ink-muted leading-relaxed mb-4">
                Full 11-agent swarm with citation mapping, GitHub grounding, novelty scoring, difficulty modeling, and repo specification.
                1-2 minutes for research-grade depth.
              </p>
              <div className="flex flex-wrap gap-2">
                {["Fetch", "Parse", "Cite", "Field", "Gap", "GitHub", "Score", "Diff", "Build", "Repo", "Synth"].map(a => (
                  <span key={a} className="font-mono text-[8px] px-2 py-1 border border-[var(--color-amber)]/30 text-[var(--color-amber)] uppercase">{a}</span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── Stats Strip ── */}
        <section className="w-full max-w-5xl mx-auto px-6 py-16 section-reveal">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            {[
              { num: "11", label: "AI Agents", sub: "Specialized models" },
              { num: "0", label: "Hallucinated Scores", sub: "GitHub-grounded" },
              { num: "$0", label: "API Cost", sub: "100% free tier" },
              { num: "5D", label: "Scoring", sub: "Novelty · Impact · Build · Time · Def" },
            ].map(s => (
              <div key={s.label} className="p-6 border border-ink-faint/10 hover:border-[var(--color-amber)]/30 transition-all">
                <p className="font-serif text-4xl font-bold text-[var(--color-amber)]">{s.num}</p>
                <p className="font-mono text-[10px] uppercase tracking-wider text-ink mt-1">{s.label}</p>
                <p className="text-[9px] text-ink-muted mt-0.5">{s.sub}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── Footer ── */}
        <footer className="w-full max-w-5xl mx-auto mt-8 text-center font-mono text-xs text-ink-muted pb-12 space-y-4 px-6">
          <div className="border-t border-ink-faint/10 pt-8">
            <div className="flex items-center justify-center gap-3 mb-2">
              <span className="font-bold text-ink text-sm tracking-tight">EXCAVATOR</span>
              <span className="text-[var(--color-amber)] opacity-60">·</span>
              <span className="text-[9px] uppercase tracking-widest opacity-50">V6 BETA</span>
            </div>
            <p className="text-[10px] leading-relaxed opacity-50 max-w-lg mx-auto">
              Powered by OpenRouter free tier · Semantic Scholar · GitHub API · Open source
            </p>
          </div>
          <a href="https://github.com/dhruva137" target="_blank" rel="noopener noreferrer" className="hover:text-[var(--color-amber)] transition-colors text-[10px]">
            Built by Dhruva P Gowda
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
          <span className="text-lg">←</span> Back
        </button>
        <div className="text-center">
          <span className="font-bold text-ink text-sm tracking-tight">EXCAVATOR</span>
          <span className="font-mono text-[9px] text-[var(--color-amber)] ml-2 uppercase">
            {mode === 'fast' ? '⚡ Fast' : '🔬 Deep'}
          </span>
        </div>
        <div className="w-16" /> {/* Spacer for centering */}
      </div>

      {/* Analysis Content */}
      <div className="w-full space-y-4 px-4">
        <ProgressiveAnalysis
          paper={paper!}
          state={analysisState}
          onReset={handleReset}
        />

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
              {showGraph ? 'Hide' : 'Show'} Citation Graph
              <span className="graph-badge">{paper.citationCount?.toLocaleString()} citations</span>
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
