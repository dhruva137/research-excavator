<div align="center">

# EXCAVATOR

**AI-Powered Research Intelligence Suite**

Turn research papers into actionable products. Paste any arXiv paper and get gap analysis, build plans, novelty scores — grounded in real data.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fdhruva137%2Fresearch-excavator)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

</div>

---

## Overview

EXCAVATOR is an open-source research intelligence engine that dissects academic papers using a multi-agent AI pipeline. Given any arXiv URL, DOI, or Semantic Scholar link, it identifies **what hasn't been built yet** and generates actionable plans to turn research into products.

### Key Features

| Feature | Description |
|---------|-------------|
| **Rapid Scan** | Groq-accelerated single-shot analysis in 3-5 seconds |
| **Deep Analysis** | Full 11-agent pipeline with citation mapping, GitHub grounding, and novelty scoring |
| **Export to Markdown** | One-click export of complete analysis reports |
| **Trending Papers** | Browse trending papers across ML, NLP, CV, Robotics |
| **Analysis History** | LocalStorage-backed history with score tracking |
| **Citation Graph** | Interactive 2D force-directed citation network explorer |
| **Paper DNA** | Lineage visualization showing a paper's intellectual ancestry |

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    EXCAVATOR V7                         │
├─────────────┬───────────────────────────────────────────┤
│             │                                           │
│  RAPID SCAN │     DEEP ANALYSIS (11 Agents)             │
│  (Groq API) │                                           │
│             │  Fetcher → Parser → Citation Mapper →     │
│  Single LLM │  Field Analyzer → Gap Hunter →            │
│  call via   │  GitHub Grounder → Novelty Scorer →       │
│  llama-3.3  │  Difficulty Modeler → Build Planner →     │
│             │  Repo Specifier → Synthesizer             │
│             │                                           │
├─────────────┴───────────────────────────────────────────┤
│                   DATA LAYER                            │
│  Semantic Scholar API │ GitHub API │ Upstash Redis Cache │
├─────────────────────────────────────────────────────────┤
│                   FRONTEND                              │
│  Next.js 16 │ React 19 │ Tailwind CSS 4 │ D3.js        │
└─────────────────────────────────────────────────────────┘
```

---

## Quick Start

### Prerequisites

- Node.js 18+
- npm or yarn

### Setup

```bash
# Clone the repository
git clone https://github.com/dhruva137/research-excavator.git
cd research-excavator

# Install dependencies
npm install

# Copy environment template
cp .env.example .env.local
# Edit .env.local with your API keys

# Start development server
npm run dev
```

### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `OPENROUTER_API_KEY` | Yes | Free tier API key from [OpenRouter](https://openrouter.ai/keys) |
| `GROQ_API_KEY` | Yes | Free tier API key from [Groq](https://console.groq.com/keys) |
| `GITHUB_TOKEN` | No | Personal access token for higher rate limits |
| `UPSTASH_REDIS_REST_URL` | No | Redis cache URL from [Upstash](https://upstash.com) |
| `UPSTASH_REDIS_REST_TOKEN` | No | Redis cache token |

---

## Technology Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router, Turbopack) |
| UI | React 19, Tailwind CSS 4 |
| Fonts | Playfair Display, DM Mono, DM Sans |
| Visualization | D3.js, react-force-graph-2d |
| AI (Fast) | Groq API (llama-3.3-70b-versatile) |
| AI (Deep) | OpenRouter free tier (multi-model fallback chains) |
| Data | Semantic Scholar API, GitHub REST API |
| Cache | Upstash Redis |
| Deployment | Vercel |

---

## Agent Pipeline

### Rapid Scan (3-5 seconds)

A single Groq-powered LLM call that produces:
- Structured paper parsing
- Gap identification (3-4 gaps)
- Build plans for top 2 gaps
- Intelligence score (5-dimensional, /100)

### Deep Analysis (1-2 minutes)

| # | Agent | Role |
|---|-------|------|
| 1 | **Fetcher** | Retrieves paper metadata from Semantic Scholar |
| 2 | **Parser** | Extracts claims, methods, datasets, limitations |
| 3 | **Citation Mapper** | Maps foundational parents and significant children |
| 4 | **Field Analyzer** | Assesses field velocity, saturation, entry barriers |
| 5 | **Gap Hunter** | Identifies 5-8 unbuilt opportunities with evidence |
| 6 | **GitHub Grounder** | Searches GitHub for existing implementations |
| 7 | **Novelty Scorer** | Scores each gap across 5 dimensions |
| 8 | **Difficulty Modeler** | Estimates engineering effort and complexity |
| 9 | **Build Planner** | Generates milestones, tech stacks, first line of code |
| 10 | **Repo Specifier** | Suggests repo names, structures, and README outlines |
| 11 | **Synthesizer** | Produces executive summary, scores, and field forecast |

---

## API Routes

| Route | Method | Description |
|-------|--------|-------------|
| `/api/paper` | POST | Fetch paper metadata from Semantic Scholar |
| `/api/analyze` | POST | Run analysis pipeline (streaming) |
| `/api/trending` | GET | Get trending papers by category |
| `/api/graph` | GET | Build citation graph data |
| `/api/cluster` | POST | Cluster citation graph nodes |
| `/api/paper-lineage` | GET | Get paper lineage for DNA view |
| `/api/density` | POST | Compute gap density map |

---

## Deployment

### Vercel (Recommended)

1. Push to GitHub
2. Import to Vercel
3. Add environment variables in Vercel dashboard
4. Deploy

### Self-hosted

```bash
npm run build
npm start
```

---

## Contributing

Contributions are welcome. Please open an issue first to discuss what you would like to change.

---

## License

MIT License. See [LICENSE](LICENSE) for details.

---

<div align="center">
  <sub>Built by <a href="https://github.com/dhruva137">Dhruva P Gowda</a></sub>
</div>
