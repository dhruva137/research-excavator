/* Agent 6: GitHub Grounder — NO LLM, pure API calls
   Grounds each gap in real GitHub data */
import { HuntedGap, GitHubGroundingResult } from "@/types/analysis";
import { withCache } from "../cache";

export async function runGitHubGrounder(
  gaps: HuntedGap[],
  paperMethodName: string
): Promise<GitHubGroundingResult[]> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github.v3+json",
    "User-Agent": "ResearchExcavator/3.0",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const results = await Promise.all(
    gaps.map(async (gap) => {
      return withCache(`gh6:${gap.gap_id}:${gap.title.slice(0, 30)}`, async () => {
        try {
          // Search 1: gap title keywords
          const q1 = encodeURIComponent(gap.title.split(" ").slice(0, 5).join(" "));
          // Search 2: method name + gap type
          const q2 = encodeURIComponent(`${paperMethodName} ${gap.type.toLowerCase()}`);

          const [r1, r2] = await Promise.all([
            fetch(`https://api.github.com/search/repositories?q=${q1}&sort=stars&per_page=5`, {
              headers,
              signal: AbortSignal.timeout(8000),
            }),
            fetch(`https://api.github.com/search/repositories?q=${q2}&sort=stars&per_page=5`, {
              headers,
              signal: AbortSignal.timeout(8000),
            }),
          ]);

          const d1 = r1.ok ? await r1.json() : { total_count: 0, items: [] };
          const d2 = r2.ok ? await r2.json() : { total_count: 0, items: [] };

          return {
            gap_id: gap.gap_id,
            github_repo_count: d1.total_count || 0,
            top_repos: (d1.items || []).slice(0, 3).map((r: any) => ({
              name: r.full_name,
              stars: r.stargazers_count,
              last_updated: r.updated_at,
              url: r.html_url,
            })),
            related_search_count: d2.total_count || 0,
          };
        } catch (e) {
          console.warn(`[GitHubGrounder] Failed for ${gap.gap_id}:`, e);
          return {
            gap_id: gap.gap_id,
            github_repo_count: -1,
            top_repos: [],
            related_search_count: -1,
          };
        }
      });
    })
  );

  return results;
}
