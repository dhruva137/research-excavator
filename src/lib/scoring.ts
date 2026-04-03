/**
 * src/lib/scoring.ts — pure TypeScript, no LLM needed
 */

export function computeGapScore(params: {
  citationCount: number
  yearPublished: number
  githubRepoCount: number
  topRepoStars: number      // stars of the biggest repo found
  gapType: string
  venueType: string
}): {
  finalScore: number;
  velocityScore: number;
  vacancyScore: number;
  venueScore: number;
  saturation: number;
} {
  const currentYear = new Date().getFullYear()
  const age = Math.max(currentYear - params.yearPublished, 0.5)

  // 1. Citation velocity (0–30 pts)
  const velocity = params.citationCount / age
  const velocityScore = Math.min(velocity / 5, 1) * 30  // caps at 150 cit/yr = full 30pts

  // 2. Market vacancy (0–40 pts)
  // Strong repos = opportunity shrinks
  const saturation = params.topRepoStars > 5000 ? 0.1 :
                     params.topRepoStars > 1000 ? 0.4 :
                     params.topRepoStars > 100  ? 0.65 :
                     params.githubRepoCount === 0 ? 1.0 : 0.85
  const vacancyScore = saturation * 40

  // 3. Recency boost (0.7x – 1.2x multiplier)
  const recencyValue = params.yearPublished >= 2024 ? 1.2 :
                  params.yearPublished >= 2022 ? 1.05 :
                  params.yearPublished >= 2020 ? 0.9 :
                  0.7

  // 4. Venue credibility (0–20 pts)
  const venueScore = params.venueType === 'top-tier' ? 20 :
                     params.venueType === 'workshop' ? 12 : 8

  // 5. Gap type ceiling
  const gapCeiling: Record<string, number> = {
    'nonexistent-tool': 99,
    'fragmented-workflow': 88,
    'deployment-gap': 82,
    'reproducibility-gap': 75,
    'evaluation-gap': 70,
    'domain-gap': 65,
    'usability-gap': 55,
    'weak-gap': 35,
  }

  const ceiling = gapCeiling[params.gapType] ?? 60
  const raw = Math.round((velocityScore + vacancyScore + venueScore) * recencyValue)
  
  return {
    finalScore: Math.min(raw, ceiling),
    velocityScore,
    vacancyScore,
    venueScore,
    saturation
  }
}
