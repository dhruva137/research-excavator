"use client";

import { AnalysisState, AGENT_ORDER, AGENT_LABELS, AgentName, AgentStatus } from "@/hooks/useAnalysisStream";
import { Paper } from "@/types/paper";
import { ScoredGap, HuntedGap, GitHubGroundingResult } from "@/types/analysis";

interface Props {
  paper: Paper;
  state: AnalysisState;
  onReset: () => void;
}

// ─── Gap type color coding ───────────────────
const GAP_COLORS: Record<string, string> = {
  LIMITATION: "#ef4444", ASSUMPTION: "#f59e0b", BENCHMARK: "#3b82f6",
  COMBINATION: "#a855f7", TOOLING: "#06b6d4", SCALE: "#ec4899",
  MODALITY: "#10b981", EVALUATION: "#6366f1",
};

export default function ProgressiveAnalysis({ paper, state, onReset }: Props) {
  const { agents, isStreaming, fullAnalysis, fatalError } = state;

  const getStatusIcon = (status: AgentStatus) => {
    switch (status) {
      case 'done': return '✓';
      case 'running': return '⟳';
      case 'error': return '✗';
      case 'skipped': return '—';
      default: return '·';
    }
  };

  const getStatusClass = (status: AgentStatus) => {
    switch (status) {
      case 'done': return 'bg-[var(--color-amber)] text-white';
      case 'running': return 'border-2 border-[var(--color-amber)] text-[var(--color-amber)] animate-pulse';
      case 'error': return 'bg-red-500 text-white';
      case 'skipped': return 'bg-ink-faint/10 text-ink-muted border border-ink-faint/20 opacity-40';
      default: return 'border border-ink-faint text-ink-muted';
    }
  };

  // Merge scored gaps with GitHub data for display
  const scoredGaps = agents.noveltyScorer?.result?.scored_gaps as ScoredGap[] | undefined;
  const huntedGaps = agents.gapHunter?.result?.gaps as HuntedGap[] | undefined;
  const githubData = agents.githubGrounder?.result as GitHubGroundingResult[] | undefined;

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">

      {/* ═══ Pipeline Progress Bar ═══ */}
      <div className="w-full overflow-x-auto py-2">
        <div className="flex items-center gap-1 min-w-[700px] px-2">
          {AGENT_ORDER.map((name, i) => {
            const agentState = agents[name];
            return (
              <div key={name} className="flex items-center flex-1">
                <div className="flex flex-col items-center gap-1 flex-1">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-mono font-bold transition-all duration-300 ${getStatusClass(agentState.status)}`}>
                    {getStatusIcon(agentState.status)}
                  </div>
                  <span className={`text-[7px] font-mono uppercase tracking-wider text-center leading-tight transition-opacity duration-300 ${agentState.status === 'done' ? 'text-[var(--color-amber)]' : agentState.status === 'skipped' ? 'text-ink-muted opacity-30' : 'text-ink-muted'}`}>
                    {AGENT_LABELS[name]}
                  </span>
                </div>
                {i < AGENT_ORDER.length - 1 && (
                  <div className={`h-px mx-0.5 transition-all duration-500 ${agentState.status === 'done' ? 'bg-[var(--color-amber)] flex-1' : agentState.status === 'skipped' ? 'bg-ink-faint/10 w-2' : 'bg-ink-faint/30 flex-1'}`} />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ═══ Agent 1: Fetcher ═══ */}
      {agents.fetcher.status === 'done' && agents.fetcher.result && (
        <div className="agent-card animate-slide-up-fade">
          <div className="agent-header">
            <span className="agent-num">1</span>
            <span className="agent-name">Fetcher · Paper Metadata</span>
          </div>
          <div className="agent-body">
            <h3 className="font-serif text-lg font-medium">{agents.fetcher.result.title}</h3>
            <p className="text-xs text-ink-muted font-mono mt-1">
              {agents.fetcher.result.authors?.slice(0, 3).join(", ")}{agents.fetcher.result.authors?.length > 3 ? " et al." : ""} · {agents.fetcher.result.year} · {agents.fetcher.result.venue} · {agents.fetcher.result.citation_count} citations
            </p>
          </div>
        </div>
      )}

      {/* ═══ Agent 2: Parser ═══ */}
      {agents.parser.status === 'done' && agents.parser.result && (
        <div className="agent-card animate-slide-up-fade">
          <div className="agent-header">
            <span className="agent-num">2</span>
            <span className="agent-name">Parser · Structured Extraction</span>
          </div>
          <div className="agent-body space-y-3">
            <p className="font-serif italic text-base">{agents.parser.result.proposed_method?.description}</p>
            <div className="flex flex-wrap gap-1.5">
              {agents.parser.result.core_claims?.slice(0, 3).map((c: any, i: number) => (
                <span key={i} className="agent-chip text-[10px]">📌 {c.claim || c}</span>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-3 text-[10px] font-mono">
              <div>
                <p className="uppercase text-[var(--color-amber)] tracking-widest">Type</p>
                <p className="text-ink mt-0.5">{agents.parser.result.paper_type}</p>
              </div>
              <div>
                <p className="uppercase text-[var(--color-amber)] tracking-widest">Datasets</p>
                <p className="text-ink mt-0.5">{agents.parser.result.datasets_used?.length || 0}</p>
              </div>
              <div>
                <p className="uppercase text-[var(--color-amber)] tracking-widest">Reproducibility</p>
                <p className="text-ink mt-0.5">{agents.parser.result.reproducibility?.reproducibility_score || "?"}/10</p>
              </div>
            </div>
            {agents.parser.result.explicit_limitations?.length > 0 && (
              <div className="border-l-2 border-ink-faint pl-3 space-y-1">
                <p className="text-[9px] font-mono uppercase text-ink-muted">Stated Limitations</p>
                {agents.parser.result.explicit_limitations.slice(0, 3).map((l: string, i: number) => (
                  <p key={i} className="text-[11px] text-ink-muted italic">&quot;{l}&quot;</p>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══ Agent 3: Citation Mapper ═══ */}
      {agents.citationMapper.status === 'done' && agents.citationMapper.result && (
        <div className="agent-card animate-slide-up-fade">
          <div className="agent-header">
            <span className="agent-num">3</span>
            <span className="agent-name">Citation Mapper · Lineage</span>
          </div>
          <div className="agent-body">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <p className="text-[9px] font-mono uppercase text-[var(--color-amber)]">Foundational Parents</p>
                {agents.citationMapper.result.foundational_parents?.slice(0, 4).map((p: any, i: number) => (
                  <div key={i} className="text-[11px] border-l-2 border-blue-400/30 pl-2">
                    <p className="font-medium text-ink line-clamp-1">{p.title}</p>
                    <p className="text-ink-muted text-[9px]">{p.year} · {p.influence_type} · {p.why_foundational?.slice(0, 80)}</p>
                  </div>
                ))}
              </div>
              <div className="space-y-2">
                <p className="text-[9px] font-mono uppercase text-[var(--color-amber)]">Significant Children</p>
                {agents.citationMapper.result.significant_children?.slice(0, 4).map((c: any, i: number) => (
                  <div key={i} className="text-[11px] border-l-2 border-green-400/30 pl-2">
                    <p className="font-medium text-ink line-clamp-1">{c.title}</p>
                    <p className="text-ink-muted text-[9px]">{c.year} · {c.citation_count} cits</p>
                  </div>
                ))}
              </div>
            </div>
            {agents.citationMapper.result.white_space_in_graph && (
              <div className="mt-3 p-2 bg-[var(--color-amber-pale)] border border-[var(--color-amber)]/20 text-[11px]">
                <span className="font-mono text-[9px] text-[var(--color-amber)] uppercase">White Space: </span>
                {agents.citationMapper.result.white_space_in_graph}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══ Agent 4: Field Analyzer ═══ */}
      {agents.fieldAnalyzer.status === 'done' && agents.fieldAnalyzer.result && (() => {
        const fa = agents.fieldAnalyzer.result;
        const velocityEmoji: Record<string, string> = { exploding: '🔥', fast: '⚡', steady: '📈', slowing: '📉', stagnant: '💤' };
        return (
          <div className="agent-card animate-slide-up-fade">
            <div className="agent-header">
              <span className="agent-num">4</span>
              <span className="agent-name">Field Analyzer · {fa.field_name}</span>
            </div>
            <div className="agent-body">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="dashed-border p-2">
                  <p className="text-xl">{velocityEmoji[fa.velocity] || '📊'}</p>
                  <p className="text-[9px] font-mono uppercase text-ink-muted">Velocity</p>
                  <p className="text-xs font-bold text-ink capitalize">{fa.velocity}</p>
                </div>
                <div className="dashed-border p-2">
                  <p className="text-xl font-serif">{fa.saturation_level}/10</p>
                  <p className="text-[9px] font-mono uppercase text-ink-muted">Saturation</p>
                </div>
                <div className="dashed-border p-2">
                  <p className="text-xl font-serif capitalize">{fa.entry_barrier}</p>
                  <p className="text-[9px] font-mono uppercase text-ink-muted">Barrier</p>
                </div>
                <div className="dashed-border p-2">
                  <p className="text-xl font-serif capitalize">{fa.best_time_to_build?.replace('_', ' ')}</p>
                  <p className="text-[9px] font-mono uppercase text-ink-muted">Timing</p>
                </div>
              </div>
              <p className="text-[10px] text-ink-muted mt-2 italic">{fa.timing_reasoning}</p>
            </div>
          </div>
        );
      })()}

      {/* ═══ Agent 5: Gap Hunter ═══ */}
      {agents.gapHunter.status === 'done' && huntedGaps && (
        <div className="agent-card animate-slide-up-fade">
          <div className="agent-header">
            <span className="agent-num">5</span>
            <span className="agent-name">Gap Hunter · {huntedGaps.length} Gaps Found</span>
          </div>
          <div className="agent-body space-y-3">
            {huntedGaps.map((gap, i) => (
              <div key={gap.gap_id || i} className="border-l-3 pl-3 space-y-1" style={{ borderColor: GAP_COLORS[gap.type] || '#888' }}>
                <div className="flex items-center gap-2">
                  <span className="text-[8px] font-mono px-1.5 py-0.5 rounded-sm text-white uppercase font-bold" style={{ backgroundColor: GAP_COLORS[gap.type] || '#888' }}>
                    {gap.type}
                  </span>
                  <span className="text-sm font-medium text-ink">{gap.title}</span>
                </div>
                <p className="text-[11px] text-ink-muted">{gap.description}</p>
                <p className="text-[10px] text-ink-muted italic">Evidence: &quot;{gap.evidence_from_paper}&quot;</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ═══ Agent 6: GitHub Grounder ═══ */}
      {agents.githubGrounder.status === 'done' && githubData && (
        <div className="agent-card animate-slide-up-fade">
          <div className="agent-header">
            <span className="agent-num">6</span>
            <span className="agent-name">GitHub Grounder · Real Evidence</span>
          </div>
          <div className="agent-body">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {githubData.map((g, i) => (
                <div key={g.gap_id || i} className="flex items-center justify-between text-[10px] font-mono p-2 dashed-border">
                  <span className="text-ink truncate mr-2">{g.gap_id}</span>
                  <span className={`px-1.5 py-0.5 rounded-sm ${g.github_repo_count === 0 ? 'bg-green-100 text-green-700' : g.github_repo_count < 5 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}`}>
                    {g.github_repo_count} repos
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ═══ Agent 7: Novelty Scorer ═══ */}
      {agents.noveltyScorer.status === 'done' && scoredGaps && (
        <div className="agent-card animate-slide-up-fade">
          <div className="agent-header">
            <span className="agent-num">7</span>
            <span className="agent-name">Novelty Scorer · 5-Dimension Scoring</span>
          </div>
          <div className="agent-body space-y-3">
            {scoredGaps.sort((a, b) => b.composite_score - a.composite_score).map((sg, i) => {
              const gap = huntedGaps?.find(g => g.gap_id === sg.gap_id);
              const gh = githubData?.find(g => g.gap_id === sg.gap_id);
              return (
                <div key={sg.gap_id || i} className={`p-3 rounded-sm border transition-all ${i === 0 ? 'border-[var(--color-amber)] bg-[var(--color-amber-pale)]' : 'border-ink-faint/30'}`}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {i === 0 && <span className="text-[8px] font-mono bg-[var(--color-amber)] text-white px-1.5 py-0.5 rounded-sm uppercase font-bold">TOP PICK</span>}
                      <span className="text-sm font-medium text-ink">{gap?.title || sg.gap_id}</span>
                    </div>
                    <span className="font-serif text-2xl font-bold text-[var(--color-amber)]">{sg.composite_score?.toFixed(1)}</span>
                  </div>
                  {/* 5 dimension bars */}
                  <div className="grid grid-cols-5 gap-1 mb-2">
                    {(['novelty', 'impact', 'buildability', 'timing', 'defensibility'] as const).map(dim => (
                      <div key={dim} className="text-center">
                        <div className="h-1 bg-ink-faint/20 relative overflow-hidden rounded-full">
                          <div className="h-full bg-[var(--color-amber)] rounded-full" style={{ width: `${((sg.scores?.[dim]?.score || 0) / 10) * 100}%` }} />
                        </div>
                        <span className="text-[7px] font-mono text-ink-muted uppercase">{dim.slice(0, 4)}</span>
                      </div>
                    ))}
                  </div>
                  {/* Receipts */}
                  <div className="flex flex-wrap gap-1.5 text-[9px] font-mono">
                    {gh && <span className={`px-1.5 py-0.5 rounded-sm border ${gh.github_repo_count === 0 ? 'border-green-300 text-green-600 bg-green-50' : 'border-red-300 text-red-500 bg-red-50'}`}>{gh.github_repo_count} repos</span>}
                    {gh?.top_repos?.slice(0, 2).map((r, ri) => (
                      <a key={ri} href={r.url} target="_blank" rel="noopener noreferrer" className="px-1.5 py-0.5 rounded-sm border border-ink-faint/30 text-ink-muted hover:border-[var(--color-amber)] transition-colors">
                        {r.name} ★{r.stars}
                      </a>
                    ))}
                  </div>
                  <p className="text-[10px] text-ink-muted mt-1.5 italic">{sg.tldr}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ═══ Agents 8-10: Difficulty + Build Plan + Repo ═══ */}
      {agents.buildPlanner.status === 'done' && agents.buildPlanner.result?.plans && (
        <div className="agent-card animate-slide-up-fade">
          <div className="agent-header">
            <span className="agent-num">9</span>
            <span className="agent-name">Build Planner · Actionable Plans</span>
          </div>
          <div className="agent-body space-y-4">
            {agents.buildPlanner.result.plans.map((plan: any, i: number) => (
              <div key={plan.gap_id || i} className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-lg font-bold text-[var(--color-amber)]">{plan.project_name}</span>
                </div>
                <p className="text-sm italic text-ink-muted">{plan.one_line_pitch}</p>
                {/* Milestones */}
                <div className="border-l-2 border-dashed border-ink-faint ml-2 pl-4 space-y-2">
                  {plan.milestones?.map((m: any, mi: number) => (
                    <div key={mi} className="text-[11px]">
                      <span className="font-mono text-[var(--color-amber)] font-bold">W{m.week}</span>
                      <span className="mx-1 text-ink-muted">—</span>
                      <span className="font-medium text-ink">{m.title}</span>
                      <p className="text-ink-muted ml-4">{m.deliverable}</p>
                    </div>
                  ))}
                </div>
                {/* Stack */}
                <div className="text-[10px] font-mono bg-[var(--color-bg2)] p-2 dashed-border">
                  <span className="text-[var(--color-amber)]">Stack:</span> {plan.suggested_stack?.language} · {plan.suggested_stack?.key_libraries?.join(", ")}
                </div>
                {plan.first_line_of_code && (
                  <code className="block text-[10px] font-mono bg-ink text-white p-2 rounded-sm overflow-x-auto">{plan.first_line_of_code}</code>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ═══ Agent 10: Repo Specifier ═══ */}
      {agents.repoSpecifier.status === 'done' && agents.repoSpecifier.result && (
        <div className="agent-card animate-slide-up-fade">
          <div className="agent-header">
            <span className="agent-num">10</span>
            <span className="agent-name">Repo Specifier · {agents.repoSpecifier.result.repo_name}</span>
          </div>
          <div className="agent-body space-y-2">
            <p className="text-sm text-ink">{agents.repoSpecifier.result.description}</p>
            <div className="font-mono text-[10px] bg-[var(--color-bg2)] p-3 dashed-border space-y-0.5">
              {agents.repoSpecifier.result.key_files_to_create_first?.map((f: string, i: number) => (
                <p key={i} className="text-ink-muted">📄 {f}</p>
              ))}
            </div>
            <div className="flex gap-2 pt-2">
              <button
                onClick={() => window.open(`https://github.com/new?name=${encodeURIComponent(agents.repoSpecifier.result.repo_name)}`, '_blank')}
                className="text-[10px] font-mono bg-ink text-white px-3 py-1.5 hover:bg-[var(--color-amber)] transition-colors uppercase tracking-wider"
              >
                🚀 Create Repo
              </button>
              <button
                onClick={() => navigator.clipboard.writeText(JSON.stringify(agents.repoSpecifier.result, null, 2))}
                className="text-[10px] font-mono border border-ink-faint px-3 py-1.5 hover:border-[var(--color-amber)] transition-colors uppercase tracking-wider"
              >
                Copy Spec JSON
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ Agent 11: Synthesizer ═══ */}
      {agents.synthesizer.status === 'done' && agents.synthesizer.result && (() => {
        const syn = agents.synthesizer.result;
        return (
          <div className="agent-card animate-slide-up-fade border-t-[3px] border-[var(--color-amber)]">
            <div className="agent-header">
              <span className="agent-num">11</span>
              <span className="agent-name">Synthesizer · Intelligence Report</span>
            </div>
            <div className="agent-body space-y-6">
              {/* Executive Summary */}
              <div>
                <p className="text-[9px] font-mono uppercase text-[var(--color-amber)] mb-1">Executive Summary</p>
                <p className="font-serif text-base leading-relaxed">{syn.executive_summary}</p>
              </div>

              {/* Paper Intelligence Score */}
              {syn.paper_intelligence_score && (
                <div className="dashed-border p-4">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-[9px] font-mono uppercase text-[var(--color-amber)]">Paper Intelligence Score</p>
                    <span className="font-serif text-4xl font-bold text-[var(--color-amber)]">{syn.paper_intelligence_score.total}/100</span>
                  </div>
                  <div className="grid grid-cols-5 gap-2">
                    {(['reproducibility', 'empirical_rigor', 'novelty_of_method', 'practical_applicability', 'openness'] as const).map(dim => (
                      <div key={dim} className="text-center">
                        <p className="font-serif text-lg">{syn.paper_intelligence_score[dim]}</p>
                        <div className="h-1 bg-ink-faint/20 mt-1 rounded-full overflow-hidden">
                          <div className="h-full bg-[var(--color-amber)] rounded-full" style={{ width: `${(syn.paper_intelligence_score[dim] / 20) * 100}%` }} />
                        </div>
                        <p className="text-[7px] font-mono text-ink-muted mt-0.5 uppercase leading-tight">{dim.replace(/_/g, ' ').slice(0, 12)}</p>
                      </div>
                    ))}
                  </div>
                  <p className="text-[10px] text-ink-muted italic mt-2">{syn.paper_intelligence_score.drag_factor}</p>
                </div>
              )}

              {/* Builder Recommendation */}
              {syn.builder_recommendation && (
                <div className="space-y-2">
                  <p className="text-[9px] font-mono uppercase text-[var(--color-amber)]">Builder Recommendation</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {[
                      { label: '1 Month', text: syn.builder_recommendation.one_month },
                      { label: '6 Months', text: syn.builder_recommendation.six_months },
                      { label: 'To Publish', text: syn.builder_recommendation.publish },
                    ].map(r => (
                      <div key={r.label} className="dashed-border p-3">
                        <p className="text-[9px] font-mono text-[var(--color-amber)] font-bold mb-1">{r.label}</p>
                        <p className="text-[11px] text-ink">{r.text}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Field Forecast */}
              {syn.field_forecast && (
                <div className="bg-[var(--color-amber-pale)] p-4 border border-[var(--color-amber)]/20">
                  <p className="text-[9px] font-mono uppercase text-[var(--color-amber)] mb-2">12-Month Field Forecast</p>
                  <p className="text-sm text-ink">{syn.field_forecast.twelve_month_prediction}</p>
                  <div className="mt-2 space-y-1 text-[10px] text-ink-muted">
                    <p><strong>Accelerator:</strong> {syn.field_forecast.most_accelerating_gap}</p>
                    <p><strong>Will commoditize:</strong> {syn.field_forecast.will_be_commoditized}</p>
                    <p><strong>Wait for:</strong> {syn.field_forecast.last_mover_advantage}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* ═══ Action Buttons ═══ */}
      {(agents.synthesizer.status === 'done' || fatalError) && (
        <div className="flex gap-3 justify-center pt-4">
          <button onClick={onReset} className="text-[10px] font-mono border border-ink-faint px-6 py-2.5 hover:bg-ink hover:text-white transition-colors uppercase tracking-widest">
            NEW RESEARCH
          </button>
        </div>
      )}

      {/* ═══ Errors ═══ */}
      {fatalError && (
        <div className="agent-card border-red-500 bg-red-50 animate-slide-up-fade">
          <p className="text-red-600 text-sm font-mono">PIPELINE ERROR: {fatalError}</p>
        </div>
      )}
      {AGENT_ORDER.map(name => {
        const a = agents[name];
        if (a.status !== 'error') return null;
        return (
          <div key={name} className="text-[10px] font-mono text-red-500 px-4">
            ERROR [{AGENT_LABELS[name].toUpperCase()}]: {a.error}
          </div>
        );
      })}
    </div>
  );
}
