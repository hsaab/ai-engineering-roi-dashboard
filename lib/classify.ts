import type { RoiBucket } from "@/lib/data/types";

/**
 * Inputs needed to classify a developer into an ROI bucket. These can come
 * from either a per-week row or an aggregated summary — the rules use only
 * comparable values (totals or rates) so both work the same way.
 *
 * Note: `avgContextUsagePct` was removed because no public Cursor API
 * exposes context-window utilization. `bugbotCriticalFindings` was removed
 * because Cursor's Bugbot Analytics API exposes high/medium/low only.
 */
export interface ClassifyDeveloperInputs {
  cursorSpendUsd: number;
  prsMerged: number;
  qualityScore: number;
  productionDeployments: number;
  ciFailureRate: number;
  bugbotHighFindings: number;
  reworkPrs: number;
  agentRuns: number;
  aiAssistedCommittedLines: number;
  aiCodeSurvivalRate: number;
  securityScanFailures: number;
  premiumModelUsagePct: number;
  mergeRate: number;
}

export interface ClassificationResult {
  bucket: RoiBucket;
  recommendedAction: string;
  rationale: string;
}

/**
 * Tunable thresholds. In production, these would come from customer config.
 *
 * Scale assumption: classifyDeveloper is called with *windowed* aggregates
 * (e.g. 8 weeks of summed spend / merged PRs / agent runs). Quality and
 * rate fields (ciFailureRate, aiCodeSurvivalRate) are windowed averages.
 * Thresholds below reflect that scope.
 */
const HIGH_SPEND_USD = 1500; // window total, ~$190/week+
const LOW_SPEND_USD = 800; // window total, ~$100/week and below
const HIGH_QUALITY = 75; // windowed avg quality score
const LOW_QUALITY = 50; // windowed avg quality score
const HEALTHY_MERGED_PRS = 20; // window total, ~2.5/week
const LOW_MERGED_PRS = 13; // window total

/**
 * Assign an ROI bucket and recommended action.
 *
 * Order of checks matters — we evaluate the most specific signals first
 * (security risk, AI volume not surviving) before falling back to the
 * generic spend-vs-quality matrix.
 */
export function classifyDeveloper(
  inputs: ClassifyDeveloperInputs,
): ClassificationResult {
  const {
    cursorSpendUsd,
    prsMerged,
    qualityScore,
    productionDeployments,
    ciFailureRate,
    bugbotHighFindings,
    aiAssistedCommittedLines,
    aiCodeSurvivalRate,
    securityScanFailures,
  } = inputs;

  // 1) Expensive churn — high spend with sustained quality + CI problems.
  //    Severity thresholds are scaled for windowed totals so a single bad
  //    week doesn't drag a developer into the controls bucket.
  const expensiveChurn =
    cursorSpendUsd >= HIGH_SPEND_USD &&
    (qualityScore < LOW_QUALITY || prsMerged < LOW_MERGED_PRS) &&
    (ciFailureRate > 0.3 || bugbotHighFindings >= 40);
  if (expensiveChurn) {
    return {
      bucket: "Expensive churn",
      recommendedAction:
        "Temporarily cap premium model usage, require plan mode, route PRs through automated review, and coach.",
      rationale:
        "High spend with low quality, elevated CI failures, and frequent automated review findings.",
    };
  }

  // 2) Investigate — mixed/ambiguous signals worth a closer look.
  //    Two signals trigger this bucket today:
  //      - AI volume not surviving (large AI-line output that doesn't
  //        land in merged code)
  //      - Repeated security scan failures
  const aiVolumeNotSurviving =
    aiAssistedCommittedLines >= 6000 && aiCodeSurvivalRate < 0.45;
  const securityRisk = securityScanFailures >= 8;
  if (aiVolumeNotSurviving || securityRisk) {
    return {
      bucket: "Investigate",
      recommendedAction:
        "Review workflow, repo scope, prompt quality, and scanner feedback.",
      rationale: securityRisk
        ? "Repeated security scan failures despite otherwise healthy output."
        : "Large volume of AI-assisted code is not surviving into merged PRs.",
    };
  }

  // 3) AI power user producing value.
  const powerUser =
    cursorSpendUsd >= HIGH_SPEND_USD &&
    prsMerged >= HEALTHY_MERGED_PRS &&
    qualityScore >= HIGH_QUALITY &&
    productionDeployments >= 5;
  if (powerUser) {
    return {
      bucket: "AI power user producing value",
      recommendedAction:
        "Keep enabled, expand usage, and document workflow as a team best-practice example.",
      rationale:
        "High spend is translating into merged, low-defect, production-deployed output.",
    };
  }

  // 4) Efficient productive user.
  const efficient =
    cursorSpendUsd < HIGH_SPEND_USD &&
    qualityScore >= HIGH_QUALITY &&
    prsMerged >= HEALTHY_MERGED_PRS - 5;
  if (efficient) {
    return {
      bucket: "Efficient productive user",
      recommendedAction:
        "Keep enabled and share workflow as a best-practice example.",
      rationale:
        "Healthy merged PR throughput with strong quality at modest spend.",
    };
  }

  // 5) Low adoption / monitor.
  const lowAdoption =
    cursorSpendUsd < LOW_SPEND_USD &&
    inputs.agentRuns < 300 &&
    prsMerged < LOW_MERGED_PRS;
  if (lowAdoption) {
    return {
      bucket: "Low adoption / monitor",
      recommendedAction:
        "Onboarding and enablement; monitor before making spend decisions.",
      rationale: "Low spend, low usage, and low merged output.",
    };
  }

  // 6) Coach — medium/high usage with quality that is improving or inconsistent.
  return {
    bucket: "Coach",
    recommendedAction:
      "Enablement: smaller PRs, plan mode, review checklist, and pairing on tricky reviews.",
    rationale:
      "Usage is meaningful but quality signals are inconsistent — coachable rather than restrict-worthy.",
  };
}
