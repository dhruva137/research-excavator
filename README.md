# Research Excavator V5

> Paste an arXiv URL. Get evidence-based implementation gaps, grounded novelty scores, and a build plan — powered by a 5-agent AI pipeline.

## V5 Architecture

```
URL Input
   │
   ▼
[Agent 1: Extractor] ← Structured JSON extraction (Gemma 3 27B)
   │  {claims, datasets, metrics, limitations, method}
   ▼
[Agent 2: Citation Mapper] ← Semantic Scholar Graph API
   │  {parent_papers, citing_papers, field_evolution_timeline}
   ▼
[Agent 3: Gap Hunter] ← Cross-refs Agent1 + Agent2 output (Llama 3.3 70B)
   │  {gaps[], each with: claim, why_unbuilt, difficulty, impact}
   ▼
[Agent 4: Novelty Scorer] ← GitHub Search API + Agent3 (Mistral)
   │  {gap, github_implementations_found, novelty_score 0-10, reasoning}
   ▼
[Agent 5: Synthesizer] ← Final report (Gemma 3 27B)
   └─ gap report + build plan + paper DNA graph
```

## Stack
- [Next.js 16](https://nextjs.org) — App Router + Turbopack
- [OpenRouter](https://openrouter.ai) — Multi-model AI inference (free tier)
- [Semantic Scholar](https://api.semanticscholar.org) — Paper metadata & citation graphs
- [GitHub API](https://docs.github.com/en/rest) — Implementation ground-truthing
- [D3.js](https://d3js.org) — Paper DNA visualization
- [Vercel](https://vercel.com) — Hosting

## Features
- **5-Agent Pipeline**: Each cognitive job gets a specialized model
- **GitHub-Grounded Scoring**: Every gap score shows receipts (repo count, stars, citation count)
- **Paper DNA**: Temporal genealogy visualization showing idea evolution
- **Evidence-Based Gaps**: 5-type rubric (LIMITATION, ASSUMPTION, COMBINATION, SCALE, TOOLING)
- **Citation Mapping**: Full Semantic Scholar graph with evolution timeline

## Local Development
```bash
cp .env.example .env.local
# Add your OPENROUTER_API_KEY to .env.local (get free at openrouter.ai/keys)
# Add your GITHUB_TOKEN for higher rate limits
npm install
npm run dev
```

## Deploy Your Own

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/dhruva137/research-excavator&env=OPENROUTER_API_KEY)

1. Fork this repo
2. Get a free OpenRouter API key at [openrouter.ai/keys](https://openrouter.ai/keys)
3. Click Deploy, add `OPENROUTER_API_KEY` as environment variable
4. Done — your own Research Excavator is live
