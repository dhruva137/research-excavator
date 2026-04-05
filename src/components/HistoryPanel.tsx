"use client";

import { HistoryEntry } from "@/hooks/useHistory";

interface Props {
  history: HistoryEntry[];
  onAnalyze: (url: string) => void;
  onClear: () => void;
}

export default function HistoryPanel({ history, onAnalyze, onClear }: Props) {
  if (!history.length) return null;

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-ink-muted mb-1">
            RECENT ANALYSES
          </p>
        </div>
        <button
          onClick={onClear}
          className="font-mono text-[9px] uppercase tracking-wider text-ink-muted hover:text-[var(--color-red)] transition-colors border border-ink-faint/20 px-3 py-1"
        >
          Clear
        </button>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-thin">
        {history.slice(0, 8).map((entry) => (
          <button
            key={entry.id}
            onClick={() => {
              if (/^[0-9a-fA-F]{40}$/.test(entry.id)) {
                onAnalyze(`https://www.semanticscholar.org/paper/${entry.id}`);
              } else {
                onAnalyze(entry.id);
              }
            }}
            className="flex-shrink-0 text-left p-3 border border-ink-faint/10 hover:border-[var(--color-amber)]/40 transition-all duration-200 bg-[var(--color-bg2)]/30 hover:bg-[var(--color-bg2)] max-w-[240px] group"
          >
            <p className="text-[11px] text-ink leading-snug line-clamp-2 mb-1 group-hover:text-[var(--color-amber)] transition-colors">
              {entry.title}
            </p>
            <div className="flex items-center gap-2 text-[8px] font-mono text-ink-muted">
              <span>{entry.year}</span>
              <span className="text-[var(--color-amber)]/40">|</span>
              <span className="uppercase">
                {entry.mode === "fast" ? "Rapid" : "Deep"}
              </span>
              <span className="text-[var(--color-amber)]/40">|</span>
              <span>
                {new Date(entry.timestamp).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                })}
              </span>
            </div>
            {entry.score !== undefined && (
              <div className="mt-1.5">
                <div className="w-full h-1 bg-ink-faint/10 overflow-hidden">
                  <div
                    className="h-full bg-[var(--color-amber)] transition-all"
                    style={{ width: `${entry.score}%` }}
                  />
                </div>
                <span className="text-[7px] font-mono text-[var(--color-amber)]">
                  {entry.score}/100
                </span>
              </div>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
