"use client";

import React, { useEffect, useState } from 'react';

interface DensityCell {
  year: number;
  count: number;
  intensity: number;
  papers: { id: string, title: string }[];
}

interface DensityRow {
  domain: string;
  cells: DensityCell[];
}

export default function GapDensityMap({ nodes }: { nodes: any[] }) {
  const [matrix, setMatrix] = useState<DensityRow[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!nodes || nodes.length === 0) return;
    
    async function fetchDensity() {
      setLoading(true);
      try {
        const res = await fetch('/api/density', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nodes })
        });
        const data = await res.json();
        if (data.matrix) setMatrix(data.matrix);
      } catch (e) {
        console.error("Density fetch failed", e);
      } finally {
        setLoading(false);
      }
    }

    fetchDensity();
  }, [nodes]);

  if (loading) return <div className="h-48 flex items-center justify-center font-mono text-xs opacity-50 uppercase tracking-widest animate-pulse">Calculating Density...</div>;
  if (matrix.length === 0) return null;

  return (
    <div className="density-map-container mt-12 animate-slide-up-fade">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-muted">Gap Density Matrix · Year × Domain</h3>
        <div className="flex items-center gap-2">
           <span className="text-[10px] font-mono opacity-50 uppercase">Saturation</span>
           <div className="flex gap-0.5">
             {[0.2, 0.4, 0.6, 0.8, 1].map(v => (
               <div key={v} className="w-2 h-2 rounded-sm" style={{ backgroundColor: `oklch(0.55 0.1 150 / ${v})` }} />
             ))}
           </div>
        </div>
      </div>
      
      <div className="overflow-x-auto pb-4 custom-scrollbar">
        <div className="min-w-max grid grid-cols-[140px_repeat(8,1fr)] gap-1">
          {/* Header */}
          <div />
          {[2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025].map(y => (
            <div key={y} className="text-center font-mono text-[9px] opacity-40 py-2 border-b border-ink-faint/10 font-bold">{y}</div>
          ))}

          {/* Body */}
          {matrix.map((row, i) => (
            <React.Fragment key={row.domain}>
              <div className="flex items-center pr-4 border-r border-ink-faint/10 py-1">
                <span className="text-[10px] font-bold font-serif italic text-ink-muted truncate w-full" title={row.domain}>
                  {row.domain.replace('ARXIV:', '').slice(0, 18)}
                </span>
              </div>
              {row.cells.map((cell, j) => (
                <div
                  key={`${row.domain}-${cell.year}`}
                  className="group relative w-8 h-8 rounded-sm transition-all duration-300 hover:scale-110 cursor-help"
                  style={{ 
                    backgroundColor: cell.count > 0 ? `oklch(0.55 0.1 150 / ${cell.intensity})` : 'var(--color-ink-faint)',
                    border: cell.count > 0 ? 'none' : '1px dashed rgba(79, 152, 163, 0.05)'
                  }}
                >
                  {cell.count > 0 && (
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 bg-ink text-[8px] text-white opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 dashed-border shadow-xl">
                      <div className="font-mono uppercase opacity-50 mb-1">{row.domain} · {cell.year}</div>
                      <div className="font-bold mb-1 mb-2 text-[var(--color-amber)] text-[10px]">{cell.count} SPECIMENS DETECTED</div>
                      <ul className="space-y-1">
                        {cell.papers.map(p => (
                          <li key={p.id} className="border-l border-amber/30 pl-2 leading-tight">
                            {p.title.slice(0, 45)}...
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ))}
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}
