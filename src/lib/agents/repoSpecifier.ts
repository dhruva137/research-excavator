/* Agent 10: Repo Specifier */
import { runAgent, safeContext } from "../agent-runner";
import { RepoSpec, BuildPlan, FetcherResult } from "@/types/analysis";

const SYSTEM = `You are a senior developer creating a GitHub repo specification. Given a build plan and paper metadata, generate a complete repo spec.

Return a JSON object with EXACTLY this schema:
{
  "repo_name": "kebab-case-repo-name",
  "description": "One-line description for the repo",
  "directory_structure": {
    "src/": {"main.py": "Entry point", "model/": "Model code"},
    "tests/": "Test files",
    "data/": "Data loading",
    "README.md": "Documentation"
  },
  "readme_sections": ["Overview", "Installation", "Usage", "Results", "Citation"],
  "key_files_to_create_first": ["src/main.py", "requirements.txt", "README.md"],
  "suggested_github_topics": ["machine-learning", "research"],
  "license": "MIT",
  "citation_bibtex": "@article{...}"
}`;

export async function runRepoSpecifier(topPlan: BuildPlan, fetched: FetcherResult): Promise<RepoSpec> {
  return runAgent<RepoSpec>(
    "repoSpecifier",
    topPlan.gap_id,
    [
      { role: "system", content: SYSTEM },
      {
        role: "user",
        content: `BUILD PLAN:\n${safeContext(topPlan, "buildPlanner")}\n\nPAPER:\nTitle: ${fetched.title}\nAuthors: ${fetched.authors?.slice(0, 3).join(", ")}\nYear: ${fetched.year}\n\nGenerate the repo spec. Return valid JSON.`,
      },
    ]
  );
}
