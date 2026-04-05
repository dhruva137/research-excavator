"use client";

import { useState, useEffect } from "react";
import { resolvePaperId } from "@/lib/resolvePaperId";

const EXAMPLE_PILLS = [
  { label: "GaLore", id: "2205.14135" },
  { label: "Llama 2", id: "2307.09288" },
  { label: "Mamba", id: "2312.00752" },
  { label: "CLIP", id: "2106.09685" }
];

interface InputPanelProps {
  onPaperDetected: (paper: any, mode: 'fast' | 'deep') => void;
  addLog: (msg: string) => void;
  clearLogs: () => void;
  onError: (msg: string) => void;
  forceAnalyzeUrl?: string;
  isStreaming?: boolean;
}

export default function InputPanel({ onPaperDetected, addLog, clearLogs, onError, forceAnalyzeUrl, isStreaming }: InputPanelProps) {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (forceAnalyzeUrl) {
      setUrl(forceAnalyzeUrl);
      // Let React state update queue naturally before triggering, avoiding stale references
      setTimeout(() => handleExcavate('fast', forceAnalyzeUrl), 50);
    }
  }, [forceAnalyzeUrl]);

  const handleExcavate = async (selectedMode: 'fast' | 'deep' = 'fast', inputUrl: string = url) => {
    if (!inputUrl) return;
    
    setLoading(true);
    clearLogs();
    onError("");

    const paperId = resolvePaperId(inputUrl);
    
    if (!paperId) {
      onError("Couldn't resolve a valid Paper ID (arXiv, DOI, or S2ID)");
      setLoading(false);
      return;
    }

    addLog(`Target identified: ${paperId}`);
    addLog(`Mode: ${selectedMode === 'fast' ? 'RAPID-SCAN' : 'DEEP-EXCAVATE (BETA)'}`);
    addLog("Consulting global research index...");

    try {
      const paperRes = await fetch("/api/paper", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paperId }),
      });

      const paperData = await paperRes.json();
      
      if (!paperRes.ok) {
        throw new Error(paperData.error || "Failed to fetch paper metadata");
      }

      const paper = paperData.paper;
      addLog(`Specimen found: ${paper.title.length > 55 ? paper.title.substring(0, 55) + "..." : paper.title}`);
      addLog(`${paper.citationCount || 0} citations · ${paper.year}`);
      addLog(`Initializing ${selectedMode === 'fast' ? '5' : '11'}-agent pipeline...`);

      onPaperDetected(paper, selectedMode);
      setLoading(false);
    } catch (err: any) {
      onError(err.message || "An unknown error occurred");
      setLoading(false);
    }
  };

  const handlePillClick = (id: string) => {
    const freshUrl = `arxiv.org/abs/${id}`;
    setUrl(freshUrl);
    handleExcavate('fast', freshUrl);
  };

  return (
    <div className="hero-form-card specimen-input w-full max-w-3xl mx-auto dashed-border bg-[var(--color-bg2)] p-6 md:p-8">
      <div className="flex flex-col space-y-4">
        <label className="font-mono text-[10px] uppercase text-ink tracking-widest flex justify-between">
          <span>SPECIMEN URL</span>
          <span className="text-[var(--color-amber)] opacity-70">V6 BETA</span>
        </label>
        
        <div className="flex flex-col gap-4">
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            disabled={loading || isStreaming}
            placeholder="arXiv URL, DOI, or Semantic Scholar Link"
            className="w-full bg-transparent border-b border-ink-faint py-3 font-mono text-sm text-ink outline-none focus:border-[var(--color-amber)] transition-colors disabled:opacity-50"
          />
          
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => handleExcavate('fast')}
              disabled={loading || isStreaming}
              className="flex-1 bg-[var(--color-amber)] hover:opacity-90 text-black font-mono uppercase text-xs px-6 py-4 transition-all disabled:opacity-50 flex flex-col items-center justify-center gap-1 shadow-lg shadow-[var(--color-amber)]/20"
            >
              {loading || isStreaming ? (
                <span className="flex items-center gap-2 text-black/80">
                  <span className="w-2 h-2 rounded-full bg-black animate-pulse" />
                  EXCAVATING...
                </span>
              ) : (
                <>
                  <span className="font-black tracking-[0.2em]">RAPID SCAN</span>
                  <span className="text-[9px] opacity-80 normal-case font-bold italic">Groq-accelerated · 3-5s</span>
                </>
              )}
            </button>
            
            <button
              onClick={() => handleExcavate('deep')}
              disabled={loading || isStreaming}
              className="flex-1 border border-white/10 hover:border-[var(--color-amber)]/40 hover:bg-white/5 text-white font-mono uppercase text-xs px-6 py-4 transition-all disabled:opacity-50 flex flex-col items-center justify-center gap-1 group"
            >
              {loading || isStreaming ? (
                <span className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[var(--color-amber)] animate-pulse" />
                  EXCAVATING...
                </span>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <span className="font-bold tracking-widest group-hover:text-[var(--color-amber)]">DEEP ANALYSIS</span>
                    <span className="bg-[var(--color-amber)] text-black text-[8px] px-1.5 py-0.5 rounded font-black">BETA</span>
                  </div>
                  <span className="text-[9px] opacity-70 normal-case font-normal italic">11-Agent Pipeline · 1-2 min</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-2 mt-2">
          <span className="text-[10px] uppercase font-mono text-ink-muted tracking-widest opacity-70">
            Click here for a demo:
          </span>
          <div className="flex flex-wrap gap-2">
            {EXAMPLE_PILLS.map((pill, i) => (
              <button
                key={pill.label}
                onClick={() => handlePillClick(pill.id)}
                disabled={loading}
                className="sample-chip text-[10px] uppercase tracking-wider font-mono text-ink-muted border border-ink-faint px-3 py-1 hover:border-[var(--color-amber)] hover:text-[var(--color-amber)] transition-colors"
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
