"use client";

import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";

interface PaperNode {
  id: string;
  title: string;
  year: number;
  citations: number;
  influence: number;
  fields: string[];
  type: "seed" | "ancestor" | "descendant";
}

interface PaperEdge {
  source: string;
  target: string;
  weight: number;
}

interface PaperDNAProps {
  paperId: string;
}

export default function PaperDNA({ paperId }: PaperDNAProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [data, setData] = useState<{
    nodes: PaperNode[];
    edges: PaperEdge[];
    stats: any;
    yearRange: { min: number; max: number };
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [hoveredNode, setHoveredNode] = useState<PaperNode | null>(null);

  useEffect(() => {
    if (!paperId) return;
    setLoading(true);
    fetch(`/api/paper-lineage?paperId=${encodeURIComponent(paperId)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.error) throw new Error(d.error);
        setData(d);
      })
      .catch((e) => console.error("Paper DNA fetch failed:", e))
      .finally(() => setLoading(false));
  }, [paperId]);

  useEffect(() => {
    if (!data || !svgRef.current || !containerRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const width = containerRef.current.clientWidth;
    const height = 360;
    const margin = { top: 30, right: 20, bottom: 40, left: 20 };

    svg.attr("width", width).attr("height", height);

    const { nodes, yearRange } = data;
    if (!nodes.length) return;

    // Scales
    const xScale = d3
      .scaleLinear()
      .domain([yearRange.min - 1, yearRange.max + 1])
      .range([margin.left + 30, width - margin.right - 30]);

    const maxCitations = Math.max(...nodes.map((n) => n.citations), 1);
    const rScale = d3
      .scaleSqrt()
      .domain([0, maxCitations])
      .range([3, 22]);

    // Color by type
    const colorMap = {
      seed: "var(--color-amber, #d4a017)",
      ancestor: "rgba(100, 120, 160, 0.7)",
      descendant: "rgba(80, 180, 130, 0.7)",
    };

    // Force simulation — position by year, spread vertically
    const simNodes = nodes.map((n) => ({
      ...n,
      x: xScale(n.year || yearRange.min),
      y: height / 2 + (Math.random() - 0.5) * 180,
    }));

    const simulation = d3
      .forceSimulation(simNodes as any)
      .force("x", d3.forceX((d: any) => xScale(d.year || yearRange.min)).strength(0.8))
      .force("y", d3.forceY(height / 2).strength(0.05))
      .force("collide", d3.forceCollide((d: any) => rScale(d.citations) + 2).strength(0.7))
      .stop();

    // Run simulation synchronously
    for (let i = 0; i < 120; i++) simulation.tick();

    // Year axis
    const years = d3.range(yearRange.min, yearRange.max + 1);
    const axisG = svg.append("g").attr("class", "year-axis");
    
    axisG
      .selectAll("line")
      .data(years)
      .enter()
      .append("line")
      .attr("x1", (d) => xScale(d))
      .attr("x2", (d) => xScale(d))
      .attr("y1", margin.top)
      .attr("y2", height - margin.bottom)
      .attr("stroke", "var(--color-ink-faint, #ddd)")
      .attr("stroke-width", 0.5)
      .attr("stroke-dasharray", "2,4")
      .attr("opacity", 0.4);

    axisG
      .selectAll("text")
      .data(years)
      .enter()
      .append("text")
      .attr("x", (d) => xScale(d))
      .attr("y", height - 10)
      .attr("text-anchor", "middle")
      .attr("font-size", "9px")
      .attr("font-family", "'DM Mono', monospace")
      .attr("fill", "var(--color-ink-muted, #999)")
      .text((d) => String(d));

    // Draw edges (subtle)
    const edgeG = svg.append("g");
    for (const edge of data.edges) {
      const source = simNodes.find((n) => n.id === edge.source);
      const target = simNodes.find((n) => n.id === edge.target);
      if (!source || !target) continue;
      edgeG
        .append("line")
        .attr("x1", (source as any).x)
        .attr("y1", (source as any).y)
        .attr("x2", (target as any).x)
        .attr("y2", (target as any).y)
        .attr("stroke", "var(--color-ink-faint, #ddd)")
        .attr("stroke-width", 0.6)
        .attr("opacity", 0.2);
    }

    // Draw nodes
    const nodeG = svg.append("g");
    const circles = nodeG
      .selectAll("circle")
      .data(simNodes)
      .enter()
      .append("circle")
      .attr("cx", (d: any) => d.x)
      .attr("cy", (d: any) => d.y)
      .attr("r", (d) => rScale(d.citations))
      .attr("fill", (d) => colorMap[d.type])
      .attr("stroke", (d) => d.type === "seed" ? "var(--color-amber, #d4a017)" : "transparent")
      .attr("stroke-width", (d) => d.type === "seed" ? 3 : 0)
      .attr("cursor", "pointer")
      .attr("opacity", 0)
      .transition()
      .duration(600)
      .delay((_d, i) => i * 15)
      .attr("opacity", (d) => d.type === "seed" ? 1 : 0.75);

    // Hover interactivity
    nodeG
      .selectAll("circle")
      .on("mouseenter", function (_event, d: any) {
        d3.select(this)
          .transition()
          .duration(150)
          .attr("opacity", 1)
          .attr("stroke", "var(--color-amber, #d4a017)")
          .attr("stroke-width", 2);
        setHoveredNode(d);
      })
      .on("mouseleave", function (_event, d: any) {
        d3.select(this)
          .transition()
          .duration(150)
          .attr("opacity", d.type === "seed" ? 1 : 0.75)
          .attr("stroke", d.type === "seed" ? "var(--color-amber, #d4a017)" : "transparent")
          .attr("stroke-width", d.type === "seed" ? 3 : 0);
        setHoveredNode(null);
      });

    // Seed label
    const seed = simNodes.find((n) => n.type === "seed");
    if (seed) {
      svg
        .append("text")
        .attr("x", (seed as any).x)
        .attr("y", (seed as any).y - rScale(seed.citations) - 6)
        .attr("text-anchor", "middle")
        .attr("font-size", "10px")
        .attr("font-family", "'DM Mono', monospace")
        .attr("font-weight", "bold")
        .attr("fill", "var(--color-amber, #d4a017)")
        .text("THIS PAPER");
    }
  }, [data]);

  if (loading) {
    return (
      <div className="w-full py-12 text-center">
        <div className="inline-flex items-center gap-2 font-mono text-xs text-ink-muted">
          <span className="w-2 h-2 rounded-full bg-[var(--color-amber)] animate-pulse" />
          Mapping paper genealogy...
        </div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="w-full space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-mono text-[10px] uppercase tracking-widest text-[var(--color-amber)]">
            Paper DNA · Evolutionary Lineage
          </h3>
          <p className="text-[10px] text-ink-muted font-mono mt-1">
            {data.stats.ancestors} ancestors → THIS PAPER → {data.stats.descendants} descendants
          </p>
        </div>
        <div className="flex gap-3 text-[8px] font-mono text-ink-muted">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full" style={{ background: "rgba(100, 120, 160, 0.7)" }} />
            Ancestor
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[var(--color-amber)]" />
            Seed
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full" style={{ background: "rgba(80, 180, 130, 0.7)" }} />
            Descendant
          </span>
        </div>
      </div>

      <div ref={containerRef} className="relative dashed-border overflow-hidden bg-[var(--color-bg2)]">
        <svg ref={svgRef} className="w-full" />
        
        {/* Hover tooltip */}
        {hoveredNode && (
          <div className="absolute top-3 left-3 bg-[var(--color-bg)] border border-ink-faint/30 p-2.5 shadow-md max-w-xs z-10 pointer-events-none">
            <p className="text-xs font-medium text-ink leading-snug line-clamp-2">{hoveredNode.title}</p>
            <p className="text-[10px] font-mono text-ink-muted mt-1">
              {hoveredNode.year} · {hoveredNode.citations} citations · {hoveredNode.type}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
