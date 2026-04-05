import { NextRequest, NextResponse } from "next/server";
import { withCache } from "@/lib/cache";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { repoName } = body;

    if (!repoName) {
      return NextResponse.json({ error: "Missing repoName" }, { status: 400 });
    }

    const result = await withCache(`namecheck:${repoName}`, async () => {
      const headers: Record<string, string> = { 'User-Agent': 'ResearchExcavator/1.0' };
      if (process.env.GITHUB_TOKEN) {
        headers['Authorization'] = `Bearer ${process.env.GITHUB_TOKEN}`;
      }

      // Parallel checks
      const [ghRes, pypiRes, npmRes] = await Promise.all([
        fetch(`https://api.github.com/search/repositories?q=${encodeURIComponent(repoName)}&per_page=1`, { headers, signal: AbortSignal.timeout(5000) }),
        fetch(`https://pypi.org/pypi/${encodeURIComponent(repoName)}/json`, { signal: AbortSignal.timeout(3000) }),
        fetch(`https://registry.npmjs.org/${encodeURIComponent(repoName)}`, { signal: AbortSignal.timeout(3000) })
      ]);

      const ghData = ghRes.ok ? await ghRes.json() : { total_count: 0 };
      const pypiExists = pypiRes.ok;
      const npmExists = npmRes.ok;

      const ghMatch = ghData.total_count > 0 ? ghData.items[0] : null;

      return {
        available: !ghMatch && !pypiExists && !npmExists,
        platforms: {
          github: { available: !ghMatch, match: ghMatch ? { full_name: ghMatch.full_name, stars: ghMatch.stargazers_count } : null },
          pypi: { available: !pypiExists },
          npm: { available: !npmExists }
        }
      };
    }, 3600 * 24);

    return NextResponse.json(result);

  } catch (err: any) {
    console.error("Validation failed:", err);
    return NextResponse.json({ error: "Validation failed" }, { status: 500 });
  }
}
