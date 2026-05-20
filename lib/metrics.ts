import type {
  DeveloperWeeklyMetric,
  QualityScoreDefinition,
  RoiBucket,
} from "@/lib/data/types";

/**
 * Quality Score formula
 * ----------------------------------------------------------------------
 * Quality Score is intentionally a *configurable executive signal*, not
 * absolute ground truth. In production, customers should tune these
 * weights to match their engineering standards and risk model.
 *
 * The Bugbot Analytics API exposes severity buckets `high`, `medium`,
 * and `low` only — there is no `critical` tier — so the formula does
 * not include a `criticalPenalty` term.
 *
 * Formula:
 *   base                                     100
 *   - 12  per high Bugbot finding            (slightly heavier than the
 *                                             previous 10× weight to keep
 *                                             headline scores comparable
 *                                             now that there is no
 *                                             critical tier)
 *   -  3  per medium Bugbot finding
 *   -  1  per low Bugbot finding
 *   - 25  * CI failure rate
 *   -  5  per rework PR
 *   -  8  per security scan failure
 *   - min(10, reviewerCommentCount / 4)      review friction
 *   + min( 9, 3 * productionDeployments)     deployment effectiveness
 *   + 5   when mergeRate > 0.75              merge effectiveness
 *   clamp to [0, 100]
 */
export interface QualityScoreInputs {
  bugbotHighFindings: number;
  bugbotMediumFindings: number;
  bugbotLowFindings: number;
  ciFailureRate: number;
  reworkPrs: number;
  securityScanFailures: number;
  reviewerCommentCount: number;
  productionDeployments: number;
  mergeRate: number;
}

/** Per-component breakdown used for the worked-example panel. */
export interface QualityScoreBreakdown {
  base: number;
  highPenalty: number;
  mediumPenalty: number;
  lowPenalty: number;
  ciFailurePenalty: number;
  reworkPenalty: number;
  securityPenalty: number;
  reviewFrictionPenalty: number;
  deploymentBonus: number;
  mergeBonus: number;
  rawScore: number;
  finalScore: number;
}

/** Compute the configurable Quality Score and a transparent breakdown. */
export function calculateQualityScore(
  inputs: QualityScoreInputs,
): QualityScoreBreakdown {
  const base = 100;
  const highPenalty = 12 * inputs.bugbotHighFindings;
  const mediumPenalty = 3 * inputs.bugbotMediumFindings;
  const lowPenalty = 1 * inputs.bugbotLowFindings;
  const ciFailurePenalty = 25 * inputs.ciFailureRate;
  const reworkPenalty = 5 * inputs.reworkPrs;
  const securityPenalty = 8 * inputs.securityScanFailures;
  const reviewFrictionPenalty = Math.min(10, inputs.reviewerCommentCount / 4);
  const deploymentBonus = Math.min(9, 3 * inputs.productionDeployments);
  const mergeBonus = inputs.mergeRate > 0.75 ? 5 : 0;

  const rawScore =
    base -
    highPenalty -
    mediumPenalty -
    lowPenalty -
    ciFailurePenalty -
    reworkPenalty -
    securityPenalty -
    reviewFrictionPenalty +
    deploymentBonus +
    mergeBonus;

  const finalScore = Math.max(0, Math.min(100, Math.round(rawScore)));

  return {
    base,
    highPenalty,
    mediumPenalty,
    lowPenalty,
    ciFailurePenalty: round2(ciFailurePenalty),
    reworkPenalty,
    securityPenalty,
    reviewFrictionPenalty: round2(reviewFrictionPenalty),
    deploymentBonus,
    mergeBonus,
    rawScore: round2(rawScore),
    finalScore,
  };
}

/** Convenience accessor that returns only the clamped final score. */
export function qualityScoreOnly(inputs: QualityScoreInputs): number {
  return calculateQualityScore(inputs).finalScore;
}

/** Merge Rate = PRs merged / PRs opened (0 when no PRs opened). */
export function calculateMergeRate(prsOpened: number, prsMerged: number): number {
  if (prsOpened <= 0) return 0;
  return prsMerged / prsOpened;
}

/** Spend per Merged PR = Cursor spend / PRs merged (Infinity-safe). */
export function calculateSpendPerMergedPr(spend: number, merged: number): number {
  if (merged <= 0) return spend; // surface raw spend instead of Infinity
  return spend / merged;
}

/**
 * AI Code Survival Rate = AI-assisted lines in merged PRs /
 *                         AI-assisted lines in all PRs.
 *
 * This is the share of AI-written code that actually makes it into the
 * trunk and persists. Low values indicate AI experiments that don't ship.
 */
export function calculateAiCodeSurvivalRate(
  aiLinesInMergedPrs: number,
  aiLinesInAllPrs: number,
): number {
  if (aiLinesInAllPrs <= 0) return 0;
  return aiLinesInMergedPrs / aiLinesInAllPrs;
}

/**
 * Spend at Risk = total spend across developers in Expensive Churn or
 * Investigate buckets. These are the dollars currently producing churn or
 * ambiguous output.
 */
export function calculateSpendAtRisk(
  rows: Array<Pick<DeveloperWeeklyMetric, "cursorSpendUsd" | "roiBucket">>,
): number {
  return rows.reduce((total, row) => {
    if (row.roiBucket === "Expensive churn" || row.roiBucket === "Investigate") {
      return total + row.cursorSpendUsd;
    }
    return total;
  }, 0);
}

/**
 * Estimated Savings Opportunity = 30% of spend from the Expensive Churn
 * bucket. This is a deliberately conservative demo assumption — the real
 * number depends on intervention effectiveness.
 */
export function calculateEstimatedSavingsOpportunity(
  rows: Array<Pick<DeveloperWeeklyMetric, "cursorSpendUsd" | "roiBucket">>,
): number {
  const churnSpend = rows.reduce((total, row) => {
    return row.roiBucket === "Expensive churn"
      ? total + row.cursorSpendUsd
      : total;
  }, 0);
  return 0.3 * churnSpend;
}

/** Aggregate weekly developer rows into a single per-developer summary. */
export interface DeveloperSummary {
  developerId: string;
  developerName: string;
  developerEmail: string;
  team: string;
  totalSpendUsd: number;
  agentRuns: number;
  premiumModelUsagePct: number;
  prsOpened: number;
  prsMerged: number;
  mergeRate: number;
  aiAssistedCommittedLines: number;
  totalCommittedLines: number;
  aiCodeSurvivalRate: number;
  qualityScore: number;
  ciFailureRate: number;
  bugbotHighFindings: number;
  bugbotMediumFindings: number;
  bugbotLowFindings: number;
  securityScanFailures: number;
  productionDeployments: number;
  reworkPrs: number;
  reviewerCommentCount: number;
  spendPerMergedPr: number;
  roiBucket: RoiBucket;
  recommendedAction: string;
}

/**
 * Aggregate a developer's weekly rows into a single summary. Quality Score
 * is recomputed from the aggregated inputs so the summary reflects the
 * same formula the per-week rows use.
 */
export function summarizeDeveloper(
  rows: DeveloperWeeklyMetric[],
): DeveloperSummary {
  if (rows.length === 0) {
    throw new Error("summarizeDeveloper requires at least one row");
  }
  const first = rows[0];
  const totalSpendUsd = sum(rows, (r) => r.cursorSpendUsd);
  const agentRuns = sum(rows, (r) => r.agentRuns);
  const prsOpened = sum(rows, (r) => r.prsOpened);
  const prsMerged = sum(rows, (r) => r.prsMerged);
  const aiAssistedCommittedLines = sum(rows, (r) => r.aiAssistedCommittedLines);
  const totalCommittedLines = sum(rows, (r) => r.totalCommittedLines);
  const bugbotHighFindings = sum(rows, (r) => r.bugbotHighFindings);
  const bugbotMediumFindings = sum(rows, (r) => r.bugbotMediumFindings);
  const bugbotLowFindings = sum(rows, (r) => r.bugbotLowFindings);
  const reworkPrs = sum(rows, (r) => r.reworkPrs);
  const productionDeployments = sum(rows, (r) => r.productionDeployments);
  const securityScanFailures = sum(rows, (r) => r.securityScanFailures);
  const reviewerCommentCount = sum(rows, (r) => r.reviewerCommentCount);

  const mergeRate = calculateMergeRate(prsOpened, prsMerged);
  const ciFailureRate = avg(rows.map((r) => r.ciFailureRate));
  const premiumModelUsagePct = avg(rows.map((r) => r.premiumModelUsagePct));
  const aiCodeSurvivalRate = avg(rows.map((r) => r.aiCodeSurvivalRate));

  // Quality Score at the developer level is the average of per-week scores.
  // The score formula's penalty/bonus weights are designed for *per-week*
  // counts (e.g. "−20 per critical Bugbot finding") — summing counts across
  // 8 weeks before applying the formula would over-penalize naturally
  // accumulated review noise. Averaging per-week scores keeps the
  // headline number consistent with what the per-week and trend views show.
  const qualityScore = avg(rows.map((r) => r.qualityScore));

  const spendPerMergedPr = calculateSpendPerMergedPr(totalSpendUsd, prsMerged);
  const latest = rows[rows.length - 1];

  return {
    developerId: first.developerId,
    developerName: first.developerName,
    developerEmail: first.developerEmail,
    team: first.team,
    totalSpendUsd,
    agentRuns,
    premiumModelUsagePct,
    prsOpened,
    prsMerged,
    mergeRate,
    aiAssistedCommittedLines,
    totalCommittedLines,
    aiCodeSurvivalRate,
    qualityScore,
    ciFailureRate,
    bugbotHighFindings,
    bugbotMediumFindings,
    bugbotLowFindings,
    securityScanFailures,
    productionDeployments,
    reworkPrs,
    reviewerCommentCount,
    spendPerMergedPr,
    roiBucket: latest.roiBucket,
    recommendedAction: latest.recommendedAction,
  };
}

/** Static reference doc for the Quality Score formula. */
export const qualityScoreDefinition: QualityScoreDefinition = {
  base: 100,
  description:
    "Quality Score is a configurable executive signal. It combines automated review findings, CI reliability, rework, security scans, review friction, and deployment outcomes. In production, customers tune these weights to match their engineering standards and risk model.",
  components: [
    {
      label: "High Bugbot findings",
      expression: "- 12 * high",
      rationale:
        "High-severity issues are likely to require rework or hotfixes. Bugbot's public API exposes high/medium/low only — there is no `critical` tier.",
    },
    {
      label: "Medium Bugbot findings",
      expression: "- 3 * medium",
      rationale: "Moderate review friction worth tracking but not penalizing heavily.",
    },
    {
      label: "Low Bugbot findings",
      expression: "- 1 * low",
      rationale: "Small style/quality notes; cumulative signal only.",
    },
    {
      label: "CI failure rate",
      expression: "- 25 * ciFailureRate",
      rationale: "Pipelines that fail mid-PR indicate brittle changes and waste reviewer time.",
    },
    {
      label: "Rework PRs",
      expression: "- 5 * reworkPrs",
      rationale: "PRs that needed substantial follow-up commits or re-reviews.",
    },
    {
      label: "Security scan failures",
      expression: "- 8 * securityScanFailures",
      rationale: "SAST / dependency / container findings that block merge.",
    },
    {
      label: "Review friction",
      expression: "- min(10, reviewerCommentCount / 4)",
      rationale: "High comment volume signals that reviewers had to do heavy lifting.",
    },
    {
      label: "Deployment effectiveness",
      expression: "+ min(9, 3 * productionDeployments)",
      rationale: "Code that reaches production is the best evidence of working output.",
    },
    {
      label: "Merge effectiveness",
      expression: "+ 5 if mergeRate > 0.75",
      rationale: "Consistent merging shows productive, completed work.",
    },
  ],
  caveats:
    "Weights are illustrative. In a real deployment, weights and thresholds should be tuned with the customer's engineering leadership.",
};

/* -- internal numeric helpers ------------------------------------------- */

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function sum<T>(items: T[], pick: (item: T) => number): number {
  return items.reduce((acc, item) => acc + pick(item), 0);
}

function avg(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((acc, value) => acc + value, 0) / values.length;
}
