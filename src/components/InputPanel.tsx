"use client";

import { useState, useEffect } from "react";
import { parseArxivId } from "@/lib/parseArxivId";

const EXAMPLE_PILLS = [
  { label: "GaLore", id: "2205.14135" },
  { label: "Llama 2", id: "2307.09288" },
  { label: "Mamba", id: "2312.00752" },
  { label: "CLIP", id: "2106.09685" }
];

interface InputPanelProps {
  onSuccess: (paper: any, analysis: any) => void;
  addLog: (msg: string) => void;
  clearLogs: () => void;
  onError: (msg: string) => void;
  forceAnalyzeUrl?: string;
}

export default function InputPanel({ onSuccess, addLog, clearLogs, onError, forceAnalyzeUrl }: InputPanelProps) {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (forceAnalyzeUrl) {
      setUrl(forceAnalyzeUrl);
      // Let React state update queue naturally before triggering, avoiding stale references
      setTimeout(() => handleExcavate(forceAnalyzeUrl), 50);
    }
  }, [forceAnalyzeUrl]);

  const handleExcavate = async (inputUrl: string = url) => {
    if (!inputUrl) return;
    
    setLoading(true);
    clearLogs();
    onError("");

    const arxivId = parseArxivId(inputUrl);
    
    if (!arxivId) {
      onError("Couldn't find an arXiv ID in that URL");
      setLoading(false);
      return;
    }

    addLog(`Detected arXiv ID: ${arxivId}`);
    addLog("Contacting Semantic Scholar...");

    try {
      // 1. Fetch paper metadata
      const paperRes = await fetch("/api/paper", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ arxivId }),
      });

      const paperData = await paperRes.json();
      
      if (!paperRes.ok) {
        throw new Error(paperData.error || "Failed to fetch paper metadata");
      }

      const paper = paperData.paper;
      addLog(`Specimen found: ${paper.title.length > 55 ? paper.title.substring(0, 55) + "..." : paper.title}`);
      addLog(`${paper.citationCount || 0} citations · ${paper.year} · ${paper.fieldsOfStudy?.[0] || 'Unknown field'}`);
      addLog(`Abstract length: ${(paper.abstract || "").length} chars`);
      addLog("Passing to gap analysis engine (Llama 3.3 70B)...");

      // 2. Fetch gap analysis
      addLog("Analyzing implementation gap...");
      const analyzeRes = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paper }),
      });

      const analyzeData = await analyzeRes.json();

      if (!analyzeRes.ok) {
        throw new Error(analyzeData.error || "Failed to generate gap analysis");
      }

      const analysis = analyzeData.analysis;
      addLog(`Gap score: ${analysis.gapScore} · Domain: ${analysis.domain}`);
      addLog("Field report ready.");

      // Delay slightly for effect before showing card
      setTimeout(() => {
        onSuccess(paper, analysis);
        setLoading(false);
      }, 800);

    } catch (err: any) {
      onError(err.message || "An unknown error occurred");
      setLoading(false);
    }
  };

  const handlePillClick = (id: string) => {
    const freshUrl = `arxiv.org/abs/${id}`;
    setUrl(freshUrl);
    handleExcavate(freshUrl);
  };

  return (
    <div className="hero-form-card specimen-input w-full max-w-3xl mx-auto dashed-border bg-[var(--color-bg2)] p-6 md:p-8">
      <div className="flex flex-col space-y-4">
        <label className="font-mono text-[10px] uppercase text-ink tracking-widest">
          SPECIMEN URL
        </label>
        
        <div className="flex flex-col md:flex-row gap-4">
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            disabled={loading}
            placeholder="arxiv.org/abs/2312.00752"
            className="flex-1 bg-transparent border-b border-ink-faint py-2 font-mono text-sm text-ink outline-none focus:border-[var(--color-amber)] transition-colors disabled:opacity-50"
          />
          <button
            onClick={() => handleExcavate()}
            disabled={loading}
            className="excavate-btn bg-ink hover:bg-[var(--color-amber)] text-white font-mono uppercase text-sm px-8 py-3 transition-colors disabled:opacity-50 flex items-center justify-center min-w-[160px]"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                EXCAVATING <span className="w-2 h-2 rounded-full bg-[var(--color-amber)] animate-pulse" />
              </span>
            ) : (
              "EXCAVATE →"
            )}
          </button>
        </div>

        <div className="flex flex-wrap gap-2 pt-2">
          {EXAMPLE_PILLS.map((pill, i) => (
            <button
              key={pill.label}
              onClick={() => handlePillClick(pill.id)}
              disabled={loading}
              className="sample-chip text-xs font-mono text-ink-muted border border-ink-faint px-3 py-1 hover:border-[var(--color-amber)] transition-colors"
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
