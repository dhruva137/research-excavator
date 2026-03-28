# Research Excavator

Paste an arXiv URL. Get back the implementation gap, build plan, and repo spec.

## Stack
- [Next.js 14](https://nextjs.org) — App Router
- [Groq](https://groq.com) — Free AI inference (Llama 3.3 70B)  
- [Semantic Scholar](https://api.semanticscholar.org) — Paper metadata (no key needed)
- [Vercel](https://vercel.com) — Hosting

## Deploy Your Own

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/dhruvapgowda/research-excavator&env=GROQ_API_KEY)

1. Fork this repo
2. Get a free Groq API key at [console.groq.com](https://console.groq.com)
3. Click Deploy, add GROQ_API_KEY as environment variable
4. Done — your own Research Excavator is live

## Local Development
```bash
cp .env.example .env.local
# Add your GROQ_API_KEY to .env.local
npm install
npm run dev
```
