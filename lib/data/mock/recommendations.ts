import type { RecommendationCard } from "@/lib/data/types";

/**
 * Hand-curated recommendation cards for the Recommended Actions page.
 *
 * These reflect the same archetypes captured in
 * `developerWeeklyMetrics.ts`. Production would derive these cards from
 * the normalized rows instead of hand-curating them, but the demo uses
 * a fixed list to keep the narrative readable.
 */
export const mockRecommendations: RecommendationCard[] = [
  // ---- EXPAND ---------------------------------------------------------
  {
    id: "expand-avery",
    group: "Expand",
    target: "Avery Stone",
    team: "Payments",
    reason: "High spend, high merge rate, high Quality Score, strong AI code survival.",
    supportingMetrics: [
      "Quality Score ≥ 80 every week",
      "Merge rate consistently above 90%",
      "Multiple production deployments per week",
      "Bugbot findings near zero",
    ],
    recommendedAction:
      "Keep premium model access and document workflow as a Payments-team playbook.",
    expectedOutcome:
      "Scale productive AI usage patterns to other teams and reduce ramp time.",
    sourceSignals: [
      "Cursor (spend, AI lines, agent runs)",
      "Azure DevOps (PR merges)",
      "Release tooling (production deployments)",
    ],
  },
  {
    id: "expand-cameron",
    group: "Expand",
    target: "Cameron Lee",
    team: "Developer Platform",
    reason: "Strong review hygiene and consistent quality across many PRs.",
    supportingMetrics: [
      "High reviewer comment count on others' PRs",
      "Consistently merged, low-defect output",
      "Strong AI code survival rate",
    ],
    recommendedAction: "Use as enablement lead for team practices and PR review checklists.",
    expectedOutcome: "Raise team-wide PR quality by codifying review standards.",
    sourceSignals: ["Cursor (usage)", "Azure DevOps (reviews + merges)"],
  },

  // ---- COACH ----------------------------------------------------------
  {
    id: "coach-elliot",
    group: "Coach",
    target: "Elliot Vega",
    team: "Member Portal",
    reason: "High AI lines but inconsistent quality and large PRs.",
    supportingMetrics: [
      "AI-assisted lines consistently >1,000 per week",
      "AI Code Survival Rate around 45–52%",
      "CI failure rate elevated",
    ],
    recommendedAction:
      "Encourage smaller PRs, require plan mode for refactors, add review checklist.",
    expectedOutcome:
      "Improve AI Code Survival Rate and reduce rework on large refactors.",
    sourceSignals: ["Cursor (AI lines, agent runs)", "Azure DevOps (PR size)", "CI/CD (failure rate)"],
  },
  {
    id: "coach-finley",
    group: "Coach",
    target: "Finley Brooks",
    team: "Claims Platform",
    reason: "Quality trend improving after early coaching intervention.",
    supportingMetrics: [
      "Quality Score moved from low 50s into the high 70s",
      "Merge rate climbed week-over-week",
      "Bugbot findings dropped to near-zero",
    ],
    recommendedAction:
      "Continue enablement and monitor trend; no model caps required.",
    expectedOutcome: "Move from Coach into Efficient Productive bucket.",
    sourceSignals: ["Cursor (model usage)", "Azure DevOps (merges)", "CI/CD (failure rate)"],
  },

  // ---- CONTROL --------------------------------------------------------
  {
    id: "control-blake",
    group: "Control",
    target: "Blake Rivera",
    team: "Member Portal",
    reason: "High spend, low quality, high CI failures, repeated rework.",
    supportingMetrics: [
      "Cursor spend > $500 / week",
      "Quality Score < 30",
      "CI failure rate > 40%",
      "High-severity Bugbot findings every week",
    ],
    recommendedAction:
      "Temporary premium model cap, required plan mode, route PRs through automated review.",
    expectedOutcome:
      "Reduce Spend at Risk while improving output quality and CI reliability.",
    sourceSignals: [
      "Cursor (spend, model usage)",
      "Bugbot Analytics (high-severity findings)",
      "Azure Pipelines (CI failure rate)",
      "Azure DevOps Git (merge rate)",
    ],
  },
  {
    id: "control-taylor",
    group: "Control",
    target: "Taylor Knox",
    team: "Data Services",
    reason: "Premium model usage is high relative to average output quality.",
    supportingMetrics: [
      "Premium model token share > 90%",
      "Quality Score in mid-60s",
      "Several closed/abandoned experimental PRs",
    ],
    recommendedAction:
      "Shift routine work to lower-cost models; reserve premium models for complex PRs.",
    expectedOutcome:
      "Reduce per-developer spend without harming throughput.",
    sourceSignals: ["Cursor (model usage, spend)", "Azure DevOps (closed PRs)"],
  },

  // ---- INVESTIGATE ----------------------------------------------------
  {
    id: "investigate-jordan",
    group: "Investigate",
    target: "Jordan Vale",
    team: "Developer Platform",
    reason:
      "Large AI-assisted line output is not landing in merged code (AI Code Survival Rate in the low 40s).",
    supportingMetrics: [
      "AI-assisted lines ≥ 800 / week",
      "AI Code Survival Rate ~40–43%",
      "Merged PRs below peer average",
      "Multiple speculative PRs closed without merging",
    ],
    recommendedAction:
      "Review prompt workflow, repo / scope patterns, rules, and PR-size guidance.",
    expectedOutcome:
      "Identify the workflow / scoping problem that is driving AI lines to be closed rather than merged.",
    sourceSignals: [
      "Cursor AI Code Tracking (committed AI lines)",
      "Azure DevOps Git (PR throughput, closed vs merged)",
    ],
  },
  {
    id: "investigate-riley",
    group: "Investigate",
    target: "Riley Quinn",
    team: "Eligibility",
    reason: "Good throughput but repeated security scan warnings/blocks.",
    supportingMetrics: [
      "2–3 security scan failures per week",
      "Otherwise healthy merge rate and Quality Score",
    ],
    recommendedAction:
      "Add security-specific review checklist and a scanner feedback loop directly in PR review.",
    expectedOutcome: "Reduce repeat security findings; protect downstream release pipeline.",
    sourceSignals: [
      "Cursor AI Code Tracking (AI lines)",
      "Customer security scanner (findings)",
      "Azure DevOps Git (PRs)",
    ],
  },
];
