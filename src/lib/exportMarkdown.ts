/* ────────────────────────────────────────────────────────
 *  Export Analysis to Markdown
 *  Generates a comprehensive, publication-ready report.
 * ──────────────────────────────────────────────────────── */

export function exportToMarkdown(analysis: any, paper: any): string {
  const p = analysis?.parser;
  const g = analysis?.gapHunter;
  const b = analysis?.buildPlanner;
  const s = analysis?.synthesizer;

  const lines: string[] = [];

  lines.push(`# EXCAVATOR Analysis Report`);
  lines.push(``);
  lines.push(`> Generated on ${new Date().toISOString().split("T")[0]} via [EXCAVATOR](https://github.com/dhruva137/research-excavator)`);
  lines.push(``);
  lines.push(`---`);
  lines.push(``);

  // Paper metadata
  lines.push(`## Paper`);
  lines.push(``);
  lines.push(`| Field | Value |`);
  lines.push(`|-------|-------|`);
  lines.push(`| **Title** | ${paper?.title || "N/A"} |`);
  lines.push(`| **Authors** | ${paper?.authors?.map((a: any) => a.name || a).slice(0, 5).join(", ") || "N/A"} |`);
  lines.push(`| **Year** | ${paper?.year || "N/A"} |`);
  lines.push(`| **Venue** | ${paper?.venue || "N/A"} |`);
  lines.push(`| **Citations** | ${paper?.citationCount?.toLocaleString() || "N/A"} |`);
  lines.push(``);

  // Executive Summary
  if (s?.executive_summary) {
    lines.push(`## Executive Summary`);
    lines.push(``);
    lines.push(s.executive_summary);
    lines.push(``);
  }

  // Intelligence Score
  if (s?.paper_intelligence_score) {
    const sc = s.paper_intelligence_score;
    lines.push(`## Intelligence Score: ${sc.total || "?"}/100`);
    lines.push(``);
    lines.push(`| Dimension | Score |`);
    lines.push(`|-----------|-------|`);
    lines.push(`| Reproducibility | ${sc.reproducibility || 0}/20 |`);
    lines.push(`| Empirical Rigor | ${sc.empirical_rigor || 0}/20 |`);
    lines.push(`| Novelty of Method | ${sc.novelty_of_method || 0}/20 |`);
    lines.push(`| Practical Applicability | ${sc.practical_applicability || 0}/20 |`);
    lines.push(`| Openness | ${sc.openness || 0}/20 |`);
    lines.push(``);
    if (sc.drag_factor) {
      lines.push(`**Drag Factor:** ${sc.drag_factor}`);
      lines.push(``);
    }
  }

  // Proposed Method
  if (p?.proposed_method) {
    lines.push(`## Proposed Method`);
    lines.push(``);
    lines.push(`**${p.proposed_method.name || "Unknown"}** — ${p.proposed_method.description || ""}`);
    lines.push(``);
    if (p.proposed_method.key_components?.length) {
      lines.push(`Key components:`);
      p.proposed_method.key_components.forEach((c: string) => lines.push(`- ${c}`));
      lines.push(``);
    }
    if (p.proposed_method.novelty_over_prior_work) {
      lines.push(`**Novelty:** ${p.proposed_method.novelty_over_prior_work}`);
      lines.push(``);
    }
  }

  // Core Claims
  if (p?.core_claims?.length) {
    lines.push(`## Core Claims`);
    lines.push(``);
    p.core_claims.forEach((c: any, i: number) => {
      lines.push(`${i + 1}. **${c.claim}** _(${c.evidence_type})_`);
    });
    lines.push(``);
  }

  // Gaps
  if (g?.gaps?.length) {
    lines.push(`## Research Gaps`);
    lines.push(``);
    g.gaps.forEach((gap: any) => {
      lines.push(`### ${gap.gap_id}: ${gap.title}`);
      lines.push(``);
      lines.push(`- **Type:** ${gap.type}`);
      lines.push(`- **Description:** ${gap.description}`);
      if (gap.evidence_from_paper) lines.push(`- **Evidence:** ${gap.evidence_from_paper}`);
      if (gap.what_would_solve_it) lines.push(`- **Solution:** ${gap.what_would_solve_it}`);
      if (gap.risk_if_unbuilt) lines.push(`- **Risk if unbuilt:** ${gap.risk_if_unbuilt}`);
      lines.push(``);
    });
  }

  // Build Plans
  if (b?.plans?.length) {
    lines.push(`## Build Plans`);
    lines.push(``);
    b.plans.forEach((plan: any) => {
      lines.push(`### ${plan.project_name}`);
      lines.push(``);
      lines.push(`> ${plan.one_line_pitch}`);
      lines.push(``);
      if (plan.milestones?.length) {
        lines.push(`| Week | Milestone | Deliverable |`);
        lines.push(`|------|-----------|-------------|`);
        plan.milestones.forEach((m: any) => {
          lines.push(`| ${m.week} | ${m.title} | ${m.deliverable} |`);
        });
        lines.push(``);
      }
      if (plan.suggested_stack) {
        lines.push(`**Stack:** ${plan.suggested_stack.language} — ${plan.suggested_stack.key_libraries?.join(", ")}`);
        lines.push(``);
      }
      if (plan.first_line_of_code) {
        lines.push("```");
        lines.push(plan.first_line_of_code);
        lines.push("```");
        lines.push(``);
      }
    });
  }

  // Builder Recommendation
  if (s?.builder_recommendation) {
    const br = s.builder_recommendation;
    lines.push(`## Builder Recommendation`);
    lines.push(``);
    lines.push(`- **1 Month (Solo):** ${br.one_month || "N/A"}`);
    lines.push(`- **6 Months (Team):** ${br.six_months || "N/A"}`);
    lines.push(`- **Publication Path:** ${br.publish || "N/A"}`);
    lines.push(``);
  }

  // Field Forecast
  if (s?.field_forecast) {
    const ff = s.field_forecast;
    lines.push(`## Field Forecast`);
    lines.push(``);
    lines.push(`- **12-Month Prediction:** ${ff.twelve_month_prediction || "N/A"}`);
    lines.push(`- **Most Accelerating Gap:** ${ff.most_accelerating_gap || "N/A"}`);
    lines.push(`- **Will Be Commoditized:** ${ff.will_be_commoditized || "N/A"}`);
    lines.push(`- **Last Mover Advantage:** ${ff.last_mover_advantage || "N/A"}`);
    lines.push(``);
  }

  lines.push(`---`);
  lines.push(``);
  lines.push(`*Report generated by EXCAVATOR — an open-source research intelligence suite.*`);

  return lines.join("\n");
}

export function downloadMarkdown(content: string, filename: string) {
  const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
