/* ────────────────────────────────────────────────────────
 *  Research Excavator V6 — Complete Type System
 *  11-agent pipeline types
 * ──────────────────────────────────────────────────────── */

// ─── Agent 1: Fetcher ────────────────────────
export interface FetcherResult {
  title: string;
  authors: string[];
  year: number;
  abstract: string;
  arxiv_id?: string;
  semantic_scholar_id?: string;
  pdf_url?: string;
  venue: string;
  citation_count: number;
  influential_citation_count: number;
}

// ─── Agent 2: Parser ─────────────────────────
export interface PaperClaim {
  claim: string;
  evidence_type: "empirical" | "theoretical" | "ablation" | "qualitative";
}

export interface DatasetInfo {
  name: string;
  size: string;
  publicly_available: boolean;
}

export interface MetricReport {
  metric: string;
  value: string;
  baseline: string;
  dataset: string;
}

export interface ImplicitAssumption {
  assumption: string;
  consequence_if_false: string;
}

export interface ParserResult {
  core_claims: PaperClaim[];
  proposed_method: {
    name: string;
    description: string;
    key_components: string[];
    novelty_over_prior_work: string;
  };
  datasets_used: DatasetInfo[];
  metrics_reported: MetricReport[];
  explicit_limitations: string[];
  future_work_stated: string[];
  implicit_assumptions: ImplicitAssumption[];
  reproducibility: {
    code_url: string;
    data_url: string;
    compute_required: string;
    reproducibility_score: number;
  };
  paper_type: "benchmark" | "method" | "survey" | "application" | "theory";
}

// ─── Agent 3: Citation Mapper ────────────────
export interface FoundationalParent {
  title: string;
  year: number;
  why_foundational: string;
  influence_type: "method" | "dataset" | "evaluation" | "framing";
}

export interface SignificantChild {
  title: string;
  year: number;
  what_they_extended: string;
  citation_count: number;
}

export interface CitationMapperResult {
  foundational_parents: FoundationalParent[];
  significant_children: SignificantChild[];
  white_space_in_graph: string;
}

// ─── Agent 4: Field Analyzer ─────────────────
export interface FieldAnalysis {
  field_name: string;
  field_age_years: number;
  velocity: "exploding" | "fast" | "steady" | "slowing" | "stagnant";
  velocity_reasoning: string;
  saturation_level: number;
  saturation_reasoning: string;
  entry_barrier: "low" | "medium" | "high";
  entry_barrier_reasoning: string;
  dominant_institutions: string[];
  open_source_health: "strong" | "moderate" | "weak";
  best_time_to_build: "now" | "6_months" | "too_early" | "too_late";
  timing_reasoning: string;
}

// ─── Agent 5: Gap Hunter ─────────────────────
export type GapType =
  | "LIMITATION"
  | "ASSUMPTION"
  | "BENCHMARK"
  | "COMBINATION"
  | "TOOLING"
  | "SCALE"
  | "MODALITY"
  | "EVALUATION";

export interface HuntedGap {
  gap_id: string;
  type: GapType;
  title: string;
  description: string;
  evidence_from_paper: string;
  what_would_solve_it: string;
  prerequisite_knowledge: string[];
  risk_if_unbuilt: string;
}

export interface GapHunterResult {
  gaps: HuntedGap[];
}

// ─── Agent 6: GitHub Grounder ────────────────
export interface GitHubGroundingResult {
  gap_id: string;
  github_repo_count: number;
  top_repos: {
    name: string;
    stars: number;
    last_updated: string;
    url: string;
  }[];
  related_search_count: number;
}

// ─── Agent 7: Novelty Scorer ─────────────────
export interface GapScoreDimension {
  score: number;
  reasoning: string;
}

export interface ScoredGap {
  gap_id: string;
  scores: {
    novelty: GapScoreDimension;
    impact: GapScoreDimension;
    buildability: GapScoreDimension;
    timing: GapScoreDimension;
    defensibility: GapScoreDimension;
  };
  composite_score: number;
  composite_formula: string;
  tldr: string;
}

export interface NoveltyScoreResult {
  scored_gaps: ScoredGap[];
}

// ─── Agent 8: Difficulty Modeler ─────────────
export interface DifficultyModel {
  gap_id: string;
  time_estimate: {
    solo_engineer_months: number;
    small_team_months: number;
    confidence: "high" | "medium" | "low";
  };
  team_profile_needed: string;
  compute_cost_estimate: string;
  data_requirements: string;
  hardest_part: string;
  failure_modes: string[];
  good_starter_experiment: string;
}

export interface DifficultyResult {
  models: DifficultyModel[];
}

// ─── Agent 9: Build Planner ──────────────────
export interface Milestone {
  week: string;
  title: string;
  deliverable: string;
  validation: string;
}

export interface BuildPlan {
  gap_id: string;
  project_name: string;
  one_line_pitch: string;
  milestones: Milestone[];
  suggested_stack: {
    language: string;
    key_libraries: string[];
    infrastructure: string;
    why_this_stack: string;
  };
  first_line_of_code: string;
  reference_papers_to_read_first: string[];
  open_source_to_fork_or_study: string[];
}

export interface BuildPlannerResult {
  plans: BuildPlan[];
}

// ─── Agent 10: Repo Specifier ────────────────
export interface RepoSpec {
  repo_name: string;
  description: string;
  directory_structure: Record<string, any>;
  readme_sections: string[];
  key_files_to_create_first: string[];
  suggested_github_topics: string[];
  license: string;
  citation_bibtex: string;
}

// ─── Agent 11: Synthesizer ───────────────────
export interface PaperIntelligenceScore {
  reproducibility: number;
  empirical_rigor: number;
  novelty_of_method: number;
  practical_applicability: number;
  openness: number;
  total: number;
  drag_factor: string;
}

export interface BuilderRecommendation {
  one_month: string;
  six_months: string;
  publish: string;
}

export interface FieldForecast {
  twelve_month_prediction: string;
  most_accelerating_gap: string;
  will_be_commoditized: string;
  last_mover_advantage: string;
}

export interface SynthesizerResult {
  executive_summary: string;
  field_forecast: FieldForecast;
  paper_intelligence_score: PaperIntelligenceScore;
  builder_recommendation: BuilderRecommendation;
}

// ─── Full Pipeline Output ────────────────────
export interface FullAnalysis {
  fetcher: FetcherResult;
  parser: ParserResult;
  citationMapper: CitationMapperResult;
  fieldAnalyzer: FieldAnalysis;
  gapHunter: GapHunterResult;
  githubGrounder: GitHubGroundingResult[];
  noveltyScorer: NoveltyScoreResult;
  difficultyModeler: DifficultyResult;
  buildPlanner: BuildPlannerResult;
  repoSpecifier: RepoSpec;
  synthesizer: SynthesizerResult;
}

// ─── Legacy compat ───────────────────────────
export interface GapAnalysis {
  domain: string;
  repoName: string;
  hook: string;
  viralHook: string;
  gap: string;
  gapType: string;
  claim: string;
  buildPlan: { session: string; artifact: string }[];
  demoMoment: string;
  kitList: string;
  freeStack: string;
  scores: {
    proofStrength: number;
    practicalValue: number;
    toolingQuality: number;
    confidence: number;
  };
  gapScore: number;
}
