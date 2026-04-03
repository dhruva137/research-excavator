import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { nodes } = await req.json();

    if (!nodes || !Array.isArray(nodes)) {
      return NextResponse.json({ error: "Missing nodes" }, { status: 400 });
    }

    // Grid: Year (2018-2025) x Domain (Clusters)
    // We'll normalize to a 8x6 grid or similar
    const years = [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025];
    const domains = Array.from(new Set(nodes.map(n => n.cluster))).filter(Boolean);

    const matrix: any[] = [];

    domains.forEach(domain => {
      const row: any = { domain, cells: [] };
      years.forEach(year => {
        const matchingNodes = nodes.filter(n => n.cluster === domain && n.year === year);
        const count = matchingNodes.length;
        
        // Intensity based on count and "Opportunity" (if we had scores, but we'll use count for now)
        const intensity = Math.min(1, count / 5); 
        
        row.cells.push({
          year,
          count,
          intensity,
          papers: matchingNodes.slice(0, 3).map(n => ({ id: n.id, title: n.title }))
        });
      });
      matrix.push(row);
    });

    return NextResponse.json({ matrix, years });
  } catch (err: any) {
    console.error("Density calculation failed:", err);
    return NextResponse.json({ error: "Density calculation failed" }, { status: 500 });
  }
}
