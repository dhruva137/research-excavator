"use client";

import { useEffect, useState } from "react";

interface TrendingPaper {
  paperId: string;
  title: string;
  year: number;
  venue: string;
  citationCount: number;
  authors: string[];
  arxivId?: string;
  abstract: string;
}

interface Props {
  onAnalyze: (url: string) => void;
}

const CATEGORIES = [
  "machine learning",
  "natural language processing",
  "computer vision",
  "robotics",
  "reinforcement learning",
];

export default function TrendingPapers({ onAnalyze }: Props) {
  const [papers, setPapers] = useState<TrendingPaper[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState(CATEGORIES[0]);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/trending?category=${encodeURIComponent(category)}`)
      .then((r) => r.json())
      .then((d) => setPapers(d.papers || []))
      .catch(() => setPapers([]))
      .finally(() => setLoading(false));
  }, [category]);

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[var(--color-amber)] mb-1">
            TRENDING RESEARCH
          </p>
          <h2 className="font-serif italic text-2xl md:text-3xl text-ink">
            What the field is building
          </h2>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-2 mb-8">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`font-mono text-[9px] uppercase tracking-wider px-3 py-1.5 border transition-all duration-200 ${
              category === cat
                ? "border-[var(--color-amber)] text-[var(--color-amber)] bg-[var(--color-amber)]/10"
                : "border-ink-faint/20 text-ink-muted hover:border-[var(--color-amber)]/40"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Papers Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="p-5 border border-ink-faint/10 animate-pulse"
            >
              <div className="h-4 bg-ink-faint/10 rounded w-3/4 mb-3" />
              <div className="h-3 bg-ink-faint/10 rounded w-1/2 mb-2" />
              <div className="h-3 bg-ink-faint/10 rounded w-full mb-2" />
              <div className="h-3 bg-ink-faint/10 rounded w-2/3" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {papers.slice(0, 9).map((paper) => (
            <div
              key={paper.paperId}
              className="group p-5 border border-ink-faint/10 hover:border-[var(--color-amber)]/40 transition-all duration-300 cursor-pointer bg-[var(--color-bg2)]/50 hover:bg-[var(--color-bg2)]"
              onClick={() => {
                const url = paper.arxivId
                  ? `https://arxiv.org/abs/${paper.arxivId}`
                  : `https://www.semanticscholar.org/paper/${paper.paperId}`;
                onAnalyze(url);
              }}
            >
              <h3 className="text-sm font-medium text-ink leading-snug mb-2 line-clamp-2 group-hover:text-[var(--color-amber)] transition-colors">
                {paper.title}
              </h3>
              <p className="text-[10px] text-ink-muted font-mono mb-2">
                {paper.authors.join(", ")}
              </p>
              <div className="flex items-center gap-3 text-[9px] font-mono text-ink-muted">
                <span>{paper.year}</span>
                <span className="text-[var(--color-amber)]/60">|</span>
                <span>{paper.venue}</span>
                <span className="text-[var(--color-amber)]/60">|</span>
                <span className="text-[var(--color-amber)]">
                  {paper.citationCount.toLocaleString()} cit.
                </span>
              </div>
              <p className="text-[10px] text-ink-muted mt-2 line-clamp-2 leading-relaxed opacity-60">
                {paper.abstract}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
