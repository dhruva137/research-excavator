"use client";

import { useState, useRef, useEffect } from "react";
import HeroSection from "@/components/HeroSection";
import InputPanel from "@/components/InputPanel";
import GapCard from "@/components/GapCard";
import StatusLog from "@/components/StatusLog";
import { CitationGraph } from "@/components/CitationGraph";
import { Paper } from "@/types/paper";
import { GapAnalysis } from "@/types/analysis";

export default function Home() {
  const [logs, setLogs] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState("");
  const [result, setResult] = useState<{ paper: Paper; analysis: GapAnalysis } | null>(null);
  const [showGraph, setShowGraph] = useState(false);
  const [forcedUrl, setForcedUrl] = useState<string | undefined>(undefined);
  
  const gapCardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const els = document.querySelectorAll('.section-reveal')
    const obs = new IntersectionObserver(
      (entries) => entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('is-visible')
          obs.unobserve(e.target)
        }
      }),
      { threshold: 0.12 }
    )
    els.forEach(el => obs.observe(el))
    return () => obs.disconnect()
  }, [])

  const addLog = (msg: string) => {
    setLogs((prev) => [...prev, msg]);
  };

  const handleSuccess = (paper: Paper, analysis: GapAnalysis) => {
    setResult({ paper, analysis });
  };

  const handleReset = () => {
    setResult(null);
    setLogs([]);
    setErrorMsg("");
    setShowGraph(false);
    setForcedUrl(undefined);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Smooth scroll down when result appears
  useEffect(() => {
    if (result && gapCardRef.current) {
      setTimeout(() => {
        gapCardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    }
  }, [result]);

  return (
    <main className="flex min-h-screen flex-col items-center w-full max-w-5xl mx-auto py-12 md:py-24 font-sans text-ink">
      <HeroSection />
      
      <div className="w-full space-y-8 relative z-10">
        <InputPanel 
          onSuccess={handleSuccess} 
          addLog={addLog} 
          clearLogs={() => setLogs([])}
          onError={(msg) => setErrorMsg(msg)}
          forceAnalyzeUrl={forcedUrl}
        />
        
        {/* Error message inline */}
        {errorMsg && (
          <div className="w-full max-w-3xl mx-auto p-4 border border-[var(--color-red)] text-[var(--color-red)] text-sm font-mono animate-slide-up-fade">
            ⚠️ {errorMsg}
          </div>
        )}
        
        {/* Only show logs if we are not showing the final result yet */}
        {logs.length > 0 && !result && !errorMsg && (
          <StatusLog logs={logs} />
        )}
        
        {result && (
          <div ref={gapCardRef} className="space-y-4">
            <GapCard 
              paper={result.paper} 
              analysis={result.analysis} 
              onReset={handleReset} 
            />

            {result.paper && result.paper.paperId && (
              <div className="graph-section w-full max-w-3xl mx-auto mt-4 px-4 sm:px-0">
                <button
                  onClick={() => setShowGraph(!showGraph)}
                  className="graph-toggle-btn w-full justify-center sm:w-auto sm:justify-start"
                >
                  {showGraph ? 'Hide' : 'Show'} Citation Graph
                  <span className="graph-badge">{result.paper.citationCount?.toLocaleString()} citations</span>
                </button>

                {showGraph && (
                  <div className="graph-wrapper animate-slide-up-fade">
                    <h2 className="graph-heading">Citation Network</h2>
                    <p className="graph-subheading">
                      Papers this work cites and papers that cite it — click any node to explore.
                    </p>
                    <CitationGraph 
                      paperId={result.paper.paperId} 
                      onAnalyzeRequest={(id, title) => {
                        handleReset(); // clears page natively
                        setForcedUrl(id); // auto-triggers parse
                      }}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
      
      {/* ── Below-fold: About strip ─────────────────── */}
      <section className="about-strip section-reveal" aria-label="About">
        <div className="about-inner">
          <div className="about-text">
            <p className="about-eyebrow">What is this</p>
            <h2 className="about-heading">Research → Implementation gap finder</h2>
            <p className="about-body">
              Academic papers prove ideas. Developers build products. The gap between them
              is where most opportunities die quietly. Research Excavator reads any arXiv
              paper, scores the distance between the proven result and usable open-source
              tooling, then hands you a named repo, a falsifiable hook, and a 4-session
              build plan.
            </p>
          </div>
          <div className="about-stats">
            <div className="stat-block">
              <span className="stat-num">88</span>
              <span className="stat-label">avg gap score</span>
            </div>
            <div className="stat-block">
              <span className="stat-num">4</span>
              <span className="stat-label">build sessions</span>
            </div>
            <div className="stat-block">
              <span className="stat-num">0</span>
              <span className="stat-label">API keys needed</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── Upcoming features ────────────────────────── */}
      <section className="features-strip section-reveal" aria-label="Coming next">
        <p className="features-eyebrow">On the excavation roadmap</p>
        <div className="features-grid">
          {[
            { label: 'Citation Graph', desc: 'See how papers cluster. Find isolated nodes = hidden opportunities.', status: 'building' },
            { label: 'Gap Critic', desc: 'Adversarial second-pass that kills overclaimed gaps before you see them.', status: 'planned' },
            { label: 'Excavate from node', desc: 'Click any paper in the graph → run a full excavation on it instantly.', status: 'building' },
            { label: 'Field Report export', desc: 'Download the gap report as markdown, ready to paste into a README.', status: 'planned' },
          ].map(({ label, desc, status }) => (
            <div key={label} className="feature-card">
              <div className="feature-header">
                <span className="feature-name">{label}</span>
                <span className={`feature-status status-${status}`}>{status}</span>
              </div>
              <p className="feature-desc">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="w-full max-w-5xl mx-auto mt-24 text-center font-mono text-xs text-ink-muted pb-8 space-y-4">
        <div className="opacity-50 select-none text-[10px]">
          Research Excavator · Built with Groq + Semantic Scholar · Open source
        </div>
        <div className="flex flex-col sm:flex-row justify-center items-center gap-2 sm:gap-4 pt-4 border-t border-ink-faint/30 max-w-lg mx-auto">
          <a 
            href="https://github.com/dhruva137" 
            target="_blank" 
            rel="noopener noreferrer" 
            className="hover:text-[var(--color-amber)] transition-colors"
          >
            Built by Dhruva P Gowda
          </a>
          <span className="hidden sm:inline opacity-30">·</span>
          <a 
            href="https://climate-attractor.vercel.app/" 
            target="_blank" 
            rel="noopener noreferrer" 
            className="hover:text-[var(--color-amber)] transition-colors"
          >
            Explore Climate Attractor
          </a>
        </div>
      </footer>
    </main>
  );
}
