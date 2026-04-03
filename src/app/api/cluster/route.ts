import { NextRequest, NextResponse } from "next/server";
import { withCache } from "@/lib/cache";
import { decomposePaper } from "@/lib/agents/decomposer";
import { classifyGap } from "@/lib/agents/classifier";
import crypto from "crypto";

interface Node {
  id: string;
  [key: string]: any;
}

interface Link {
  source: string | { id: string };
  target: string | { id: string };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { nodes, links } = body;

    if (!nodes || !links) {
      return NextResponse.json({ error: "Missing nodes or links" }, { status: 400 });
    }

    const hash = crypto.createHash('sha256').update(JSON.stringify(body)).digest('hex').slice(0, 16);
    
    const result = await withCache(`cluster:${hash}`, async () => {
      const clusters: Record<string, string> = {};
      nodes.forEach((n: Node) => clusters[n.id] = n.id);

      const iterations = 5;
      for (let i = 0; i < iterations; i++) {
        const nodeNeighbors: Record<string, string[]> = {};
        links.forEach((l: Link) => {
          const s = typeof l.source === 'object' ? (l.source as any).id : l.source;
          const t = typeof l.target === 'object' ? (l.target as any).id : l.target;
          if (!nodeNeighbors[s]) nodeNeighbors[s] = [];
          if (!nodeNeighbors[t]) nodeNeighbors[t] = [];
          nodeNeighbors[s].push(t);
          nodeNeighbors[t].push(s);
        });

        nodes.forEach((n: Node) => {
          const neighbors = nodeNeighbors[n.id] || [];
          if (neighbors.length === 0) return;
          const counts: Record<string, number> = {};
          neighbors.forEach((neigh) => {
            const c = clusters[neigh];
            counts[c] = (counts[c] || 0) + 1;
          });
          let maxCount = -1;
          let maxCluster = clusters[n.id];
          for (const [c, count] of Object.entries(counts)) {
            if (count > maxCount) { maxCount = count; maxCluster = c; }
          }
          clusters[n.id] = maxCluster;
        });
      }

      const clusteredNodes = nodes.map((n: Node) => ({ ...n, cluster: clusters[n.id] }));
      const clusterGroups: Record<string, Node[]> = {};
      clusteredNodes.forEach((n: Node) => {
        if (!clusterGroups[n.cluster]) clusterGroups[n.cluster] = [];
        clusterGroups[n.cluster].push(n);
      });

      const clusterMeta: Record<string, any> = {};
      Object.entries(clusterGroups).forEach(([cid, pts]) => {
        const fieldCounts: Record<string, number> = {};
        pts.forEach(p => {
          const fields = p.fieldsOfStudy || (p.fields ? p.fields.split(',') : []);
          fields.forEach((f: any) => {
            const clean = String(f).trim();
            if (clean) fieldCounts[clean] = (fieldCounts[clean] || 0) + 1;
          });
        });

        const sorted = Object.entries(fieldCounts).sort(([,a], [,b]) => b - a);
        const total = pts.length;
        let label = 'Interdisciplinary';
        if (sorted.length > 0) {
          const [primary, pCount] = sorted[0];
          const secondary = sorted[1];
          if (pCount / total >= 0.4) {
            label = primary;
            if (secondary && secondary[1] / total > 0.25) label = `${primary} · ${secondary[0]}`;
          }
        }

        const avgYear = pts.reduce((sum, n) => sum + (n.year || 2020), 0) / total;
        const heatValue = Math.min(1, Math.max(0, (avgYear - 2018) / 7));
        clusterMeta[cid] = { label, avgYear, heatValue, nodeCount: total, opportunityScore: Math.round(heatValue * 100) };
      });

      return { nodes: clusteredNodes, links, clusters: clusterMeta };
    }, 3600);

    return NextResponse.json(result);
  } catch (err: any) {
    console.error("Clustering failed:", err);
    return NextResponse.json({ error: "Clustering failed" }, { status: 500 });
  }
}
