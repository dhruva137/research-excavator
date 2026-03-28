export interface GapAnalysis {
  domain: string;
  claim: string;
  gapType: string;
  gap: string;
  repoName: string;
  hook: string;
  buildPlan: { session: string; artifact: string }[];
  demoMoment: string;
  scores: {
    proofStrength: number;
    practicalValue: number;
    toolingQuality: number;
    confidence: number;
  };
  gapScore: number;
  freeStack: string;
}
