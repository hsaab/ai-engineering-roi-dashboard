import { classifyDeveloper } from "@/lib/classify";
import {
  calculateMergeRate,
  calculateSpendPerMergedPr,
  qualityScoreOnly,
} from "@/lib/metrics";
import type { DeveloperWeeklyMetric, RoiBucket } from "@/lib/data/types";
import { allWeeklySourceRefs } from "@/lib/data/mock/sourceRefs";
import { mockIdentityMap } from "@/lib/data/mock/identityMap";

/**
 * Hand-tuned per-developer per-week mock dataset.
 * -----------------------------------------------------------------------
 * Twelve fabricated developers x eight weeks = 96 rows. The numbers are
 * chosen so the dashboard tells a complete executive story:
 *   - high spend / high value (Avery)
 *   - high spend / low value  (Blake)
 *   - low  spend / high value (Casey, Morgan)
 *   - low adoption            (Devon, Parker early weeks)
 *   - context-bloat investigate (Jordan)
 *   - AI volume / low survival (Elliot)
 *   - improving after coaching (Finley)
 *   - security risk            (Riley)
 *   - premium model overuse    (Taylor)
 *   - team-lead enablement     (Cameron)
 *   - new-user ramp            (Parker)
 *
 * All numbers are illustrative. No real customer data is represented.
 */

/** Eight ISO week starts (Mondays) — December 2025 through mid-January 2026. */
const WEEKS: string[] = [
  "2025-12-01",
  "2025-12-08",
  "2025-12-15",
  "2025-12-22",
  "2025-12-29",
  "2026-01-05",
  "2026-01-12",
  "2026-01-19",
];

/** Raw archetype description used by the row generator. */
interface Archetype {
  developerId: string;
  /** Per-week values, length must match WEEKS.length. */
  weeks: Array<{
    cursorSpendUsd: number;
    agentRuns: number;
    premiumModelUsagePct: number;
    prsOpened: number;
    prsMerged: number;
    aiAssistedCommittedLines: number;
    totalCommittedLines: number;
    aiCodeSurvivalRate: number;
    bugbotHighFindings: number;
    bugbotMediumFindings: number;
    bugbotLowFindings: number;
    ciFailureRate: number;
    reworkPrs: number;
    productionDeployments: number;
    securityScanFailures: number;
    reviewerCommentCount: number;
    avgPrCycleTimeHours: number;
  }>;
}

const ARCHETYPES: Archetype[] = [
  // ---- Avery Stone — high spend, high output, high quality ----
  {
    developerId: "dev-avery-stone",
    weeks: [
      { cursorSpendUsd: 240, agentRuns: 78, premiumModelUsagePct: 0.71, prsOpened: 5, prsMerged: 5, aiAssistedCommittedLines: 620, totalCommittedLines: 910, aiCodeSurvivalRate: 0.88, bugbotHighFindings: 0, bugbotMediumFindings: 1, bugbotLowFindings: 3, ciFailureRate: 0.05, reworkPrs: 0, productionDeployments: 2, securityScanFailures: 0, reviewerCommentCount: 9, avgPrCycleTimeHours: 12 },
      { cursorSpendUsd: 275, agentRuns: 88, premiumModelUsagePct: 0.74, prsOpened: 6, prsMerged: 6, aiAssistedCommittedLines: 715, totalCommittedLines: 1020, aiCodeSurvivalRate: 0.9, bugbotHighFindings: 1, bugbotMediumFindings: 2, bugbotLowFindings: 3, ciFailureRate: 0.06, reworkPrs: 0, productionDeployments: 2, securityScanFailures: 0, reviewerCommentCount: 11, avgPrCycleTimeHours: 11 },
      { cursorSpendUsd: 260, agentRuns: 82, premiumModelUsagePct: 0.72, prsOpened: 5, prsMerged: 5, aiAssistedCommittedLines: 690, totalCommittedLines: 960, aiCodeSurvivalRate: 0.89, bugbotHighFindings: 0, bugbotMediumFindings: 1, bugbotLowFindings: 2, ciFailureRate: 0.05, reworkPrs: 0, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 8, avgPrCycleTimeHours: 13 },
      { cursorSpendUsd: 290, agentRuns: 92, premiumModelUsagePct: 0.76, prsOpened: 7, prsMerged: 6, aiAssistedCommittedLines: 770, totalCommittedLines: 1100, aiCodeSurvivalRate: 0.86, bugbotHighFindings: 1, bugbotMediumFindings: 2, bugbotLowFindings: 4, ciFailureRate: 0.07, reworkPrs: 0, productionDeployments: 2, securityScanFailures: 0, reviewerCommentCount: 12, avgPrCycleTimeHours: 12 },
      { cursorSpendUsd: 305, agentRuns: 96, premiumModelUsagePct: 0.78, prsOpened: 6, prsMerged: 6, aiAssistedCommittedLines: 805, totalCommittedLines: 1150, aiCodeSurvivalRate: 0.92, bugbotHighFindings: 0, bugbotMediumFindings: 1, bugbotLowFindings: 2, ciFailureRate: 0.04, reworkPrs: 0, productionDeployments: 2, securityScanFailures: 0, reviewerCommentCount: 10, avgPrCycleTimeHours: 10 },
      { cursorSpendUsd: 320, agentRuns: 101, premiumModelUsagePct: 0.79, prsOpened: 7, prsMerged: 7, aiAssistedCommittedLines: 880, totalCommittedLines: 1240, aiCodeSurvivalRate: 0.91, bugbotHighFindings: 0, bugbotMediumFindings: 2, bugbotLowFindings: 3, ciFailureRate: 0.05, reworkPrs: 0, productionDeployments: 3, securityScanFailures: 0, reviewerCommentCount: 13, avgPrCycleTimeHours: 11 },
      { cursorSpendUsd: 285, agentRuns: 90, premiumModelUsagePct: 0.74, prsOpened: 6, prsMerged: 6, aiAssistedCommittedLines: 760, totalCommittedLines: 1090, aiCodeSurvivalRate: 0.9, bugbotHighFindings: 1, bugbotMediumFindings: 1, bugbotLowFindings: 3, ciFailureRate: 0.06, reworkPrs: 0, productionDeployments: 2, securityScanFailures: 0, reviewerCommentCount: 11, avgPrCycleTimeHours: 12 },
      { cursorSpendUsd: 310, agentRuns: 97, premiumModelUsagePct: 0.77, prsOpened: 6, prsMerged: 6, aiAssistedCommittedLines: 820, totalCommittedLines: 1180, aiCodeSurvivalRate: 0.92, bugbotHighFindings: 0, bugbotMediumFindings: 1, bugbotLowFindings: 2, ciFailureRate: 0.05, reworkPrs: 0, productionDeployments: 2, securityScanFailures: 0, reviewerCommentCount: 9, avgPrCycleTimeHours: 11 },
    ],
  },

  // ---- Blake Rivera — Expensive churn ----
  {
    developerId: "dev-blake-rivera",
    weeks: [
      { cursorSpendUsd: 480, agentRuns: 210, premiumModelUsagePct: 0.92, prsOpened: 8, prsMerged: 2, aiAssistedCommittedLines: 1450, totalCommittedLines: 1900, aiCodeSurvivalRate: 0.32, bugbotHighFindings: 5, bugbotMediumFindings: 7, bugbotLowFindings: 6, ciFailureRate: 0.42, reworkPrs: 4, productionDeployments: 0, securityScanFailures: 1, reviewerCommentCount: 38, avgPrCycleTimeHours: 64 },
      { cursorSpendUsd: 520, agentRuns: 228, premiumModelUsagePct: 0.93, prsOpened: 9, prsMerged: 2, aiAssistedCommittedLines: 1610, totalCommittedLines: 2090, aiCodeSurvivalRate: 0.28, bugbotHighFindings: 6, bugbotMediumFindings: 6, bugbotLowFindings: 5, ciFailureRate: 0.46, reworkPrs: 5, productionDeployments: 0, securityScanFailures: 1, reviewerCommentCount: 41, avgPrCycleTimeHours: 72 },
      { cursorSpendUsd: 495, agentRuns: 215, premiumModelUsagePct: 0.91, prsOpened: 7, prsMerged: 2, aiAssistedCommittedLines: 1380, totalCommittedLines: 1820, aiCodeSurvivalRate: 0.34, bugbotHighFindings: 5, bugbotMediumFindings: 5, bugbotLowFindings: 7, ciFailureRate: 0.38, reworkPrs: 3, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 34, avgPrCycleTimeHours: 60 },
      { cursorSpendUsd: 510, agentRuns: 224, premiumModelUsagePct: 0.94, prsOpened: 8, prsMerged: 3, aiAssistedCommittedLines: 1520, totalCommittedLines: 1980, aiCodeSurvivalRate: 0.36, bugbotHighFindings: 4, bugbotMediumFindings: 7, bugbotLowFindings: 6, ciFailureRate: 0.4, reworkPrs: 4, productionDeployments: 0, securityScanFailures: 1, reviewerCommentCount: 37, avgPrCycleTimeHours: 68 },
      { cursorSpendUsd: 545, agentRuns: 236, premiumModelUsagePct: 0.95, prsOpened: 9, prsMerged: 2, aiAssistedCommittedLines: 1720, totalCommittedLines: 2210, aiCodeSurvivalRate: 0.3, bugbotHighFindings: 6, bugbotMediumFindings: 7, bugbotLowFindings: 6, ciFailureRate: 0.48, reworkPrs: 5, productionDeployments: 0, securityScanFailures: 2, reviewerCommentCount: 44, avgPrCycleTimeHours: 76 },
      { cursorSpendUsd: 500, agentRuns: 219, premiumModelUsagePct: 0.92, prsOpened: 7, prsMerged: 2, aiAssistedCommittedLines: 1430, totalCommittedLines: 1880, aiCodeSurvivalRate: 0.33, bugbotHighFindings: 5, bugbotMediumFindings: 6, bugbotLowFindings: 5, ciFailureRate: 0.41, reworkPrs: 4, productionDeployments: 0, securityScanFailures: 1, reviewerCommentCount: 36, avgPrCycleTimeHours: 66 },
      { cursorSpendUsd: 530, agentRuns: 230, premiumModelUsagePct: 0.93, prsOpened: 8, prsMerged: 3, aiAssistedCommittedLines: 1590, totalCommittedLines: 2050, aiCodeSurvivalRate: 0.35, bugbotHighFindings: 5, bugbotMediumFindings: 6, bugbotLowFindings: 6, ciFailureRate: 0.43, reworkPrs: 4, productionDeployments: 1, securityScanFailures: 1, reviewerCommentCount: 39, avgPrCycleTimeHours: 70 },
      { cursorSpendUsd: 515, agentRuns: 222, premiumModelUsagePct: 0.92, prsOpened: 8, prsMerged: 2, aiAssistedCommittedLines: 1500, totalCommittedLines: 1960, aiCodeSurvivalRate: 0.32, bugbotHighFindings: 5, bugbotMediumFindings: 6, bugbotLowFindings: 5, ciFailureRate: 0.42, reworkPrs: 4, productionDeployments: 0, securityScanFailures: 1, reviewerCommentCount: 38, avgPrCycleTimeHours: 68 },
    ],
  },

  // ---- Casey Monroe — Efficient productive ----
  {
    developerId: "dev-casey-monroe",
    weeks: [
      { cursorSpendUsd: 95, agentRuns: 42, premiumModelUsagePct: 0.28, prsOpened: 4, prsMerged: 4, aiAssistedCommittedLines: 240, totalCommittedLines: 760, aiCodeSurvivalRate: 0.85, bugbotHighFindings: 0, bugbotMediumFindings: 1, bugbotLowFindings: 2, ciFailureRate: 0.07, reworkPrs: 0, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 7, avgPrCycleTimeHours: 14 },
      { cursorSpendUsd: 108, agentRuns: 46, premiumModelUsagePct: 0.3, prsOpened: 5, prsMerged: 5, aiAssistedCommittedLines: 280, totalCommittedLines: 820, aiCodeSurvivalRate: 0.86, bugbotHighFindings: 0, bugbotMediumFindings: 0, bugbotLowFindings: 2, ciFailureRate: 0.05, reworkPrs: 0, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 6, avgPrCycleTimeHours: 12 },
      { cursorSpendUsd: 100, agentRuns: 44, premiumModelUsagePct: 0.29, prsOpened: 4, prsMerged: 4, aiAssistedCommittedLines: 250, totalCommittedLines: 770, aiCodeSurvivalRate: 0.84, bugbotHighFindings: 1, bugbotMediumFindings: 1, bugbotLowFindings: 2, ciFailureRate: 0.06, reworkPrs: 0, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 8, avgPrCycleTimeHours: 13 },
      { cursorSpendUsd: 115, agentRuns: 48, premiumModelUsagePct: 0.31, prsOpened: 5, prsMerged: 4, aiAssistedCommittedLines: 290, totalCommittedLines: 830, aiCodeSurvivalRate: 0.83, bugbotHighFindings: 0, bugbotMediumFindings: 1, bugbotLowFindings: 3, ciFailureRate: 0.06, reworkPrs: 0, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 7, avgPrCycleTimeHours: 12 },
      { cursorSpendUsd: 120, agentRuns: 50, premiumModelUsagePct: 0.32, prsOpened: 5, prsMerged: 5, aiAssistedCommittedLines: 310, totalCommittedLines: 860, aiCodeSurvivalRate: 0.87, bugbotHighFindings: 0, bugbotMediumFindings: 1, bugbotLowFindings: 2, ciFailureRate: 0.05, reworkPrs: 0, productionDeployments: 2, securityScanFailures: 0, reviewerCommentCount: 8, avgPrCycleTimeHours: 12 },
      { cursorSpendUsd: 112, agentRuns: 47, premiumModelUsagePct: 0.31, prsOpened: 5, prsMerged: 4, aiAssistedCommittedLines: 285, totalCommittedLines: 820, aiCodeSurvivalRate: 0.85, bugbotHighFindings: 0, bugbotMediumFindings: 1, bugbotLowFindings: 2, ciFailureRate: 0.06, reworkPrs: 0, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 7, avgPrCycleTimeHours: 13 },
      { cursorSpendUsd: 105, agentRuns: 44, premiumModelUsagePct: 0.3, prsOpened: 4, prsMerged: 4, aiAssistedCommittedLines: 260, totalCommittedLines: 780, aiCodeSurvivalRate: 0.86, bugbotHighFindings: 0, bugbotMediumFindings: 1, bugbotLowFindings: 2, ciFailureRate: 0.05, reworkPrs: 0, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 6, avgPrCycleTimeHours: 12 },
      { cursorSpendUsd: 118, agentRuns: 49, premiumModelUsagePct: 0.31, prsOpened: 5, prsMerged: 5, aiAssistedCommittedLines: 300, totalCommittedLines: 850, aiCodeSurvivalRate: 0.87, bugbotHighFindings: 0, bugbotMediumFindings: 1, bugbotLowFindings: 2, ciFailureRate: 0.05, reworkPrs: 0, productionDeployments: 2, securityScanFailures: 0, reviewerCommentCount: 7, avgPrCycleTimeHours: 11 },
    ],
  },

  // ---- Devon Hart — Low adoption / monitor ----
  {
    developerId: "dev-devon-hart",
    weeks: [
      { cursorSpendUsd: 22, agentRuns: 11, premiumModelUsagePct: 0.12, prsOpened: 1, prsMerged: 1, aiAssistedCommittedLines: 40, totalCommittedLines: 380, aiCodeSurvivalRate: 0.6, bugbotHighFindings: 0, bugbotMediumFindings: 0, bugbotLowFindings: 1, ciFailureRate: 0.1, reworkPrs: 0, productionDeployments: 0, securityScanFailures: 0, reviewerCommentCount: 3, avgPrCycleTimeHours: 22 },
      { cursorSpendUsd: 30, agentRuns: 14, premiumModelUsagePct: 0.14, prsOpened: 2, prsMerged: 1, aiAssistedCommittedLines: 55, totalCommittedLines: 410, aiCodeSurvivalRate: 0.55, bugbotHighFindings: 0, bugbotMediumFindings: 0, bugbotLowFindings: 1, ciFailureRate: 0.12, reworkPrs: 0, productionDeployments: 0, securityScanFailures: 0, reviewerCommentCount: 4, avgPrCycleTimeHours: 26 },
      { cursorSpendUsd: 25, agentRuns: 12, premiumModelUsagePct: 0.13, prsOpened: 1, prsMerged: 1, aiAssistedCommittedLines: 45, totalCommittedLines: 390, aiCodeSurvivalRate: 0.62, bugbotHighFindings: 0, bugbotMediumFindings: 0, bugbotLowFindings: 1, ciFailureRate: 0.1, reworkPrs: 0, productionDeployments: 0, securityScanFailures: 0, reviewerCommentCount: 3, avgPrCycleTimeHours: 24 },
      { cursorSpendUsd: 38, agentRuns: 17, premiumModelUsagePct: 0.16, prsOpened: 2, prsMerged: 1, aiAssistedCommittedLines: 65, totalCommittedLines: 420, aiCodeSurvivalRate: 0.58, bugbotHighFindings: 0, bugbotMediumFindings: 1, bugbotLowFindings: 1, ciFailureRate: 0.11, reworkPrs: 0, productionDeployments: 0, securityScanFailures: 0, reviewerCommentCount: 4, avgPrCycleTimeHours: 25 },
      { cursorSpendUsd: 35, agentRuns: 16, premiumModelUsagePct: 0.15, prsOpened: 2, prsMerged: 1, aiAssistedCommittedLines: 60, totalCommittedLines: 410, aiCodeSurvivalRate: 0.6, bugbotHighFindings: 0, bugbotMediumFindings: 0, bugbotLowFindings: 1, ciFailureRate: 0.1, reworkPrs: 0, productionDeployments: 0, securityScanFailures: 0, reviewerCommentCount: 3, avgPrCycleTimeHours: 23 },
      { cursorSpendUsd: 28, agentRuns: 13, premiumModelUsagePct: 0.13, prsOpened: 1, prsMerged: 0, aiAssistedCommittedLines: 50, totalCommittedLines: 380, aiCodeSurvivalRate: 0, bugbotHighFindings: 0, bugbotMediumFindings: 0, bugbotLowFindings: 1, ciFailureRate: 0.12, reworkPrs: 0, productionDeployments: 0, securityScanFailures: 0, reviewerCommentCount: 4, avgPrCycleTimeHours: 28 },
      { cursorSpendUsd: 42, agentRuns: 19, premiumModelUsagePct: 0.17, prsOpened: 2, prsMerged: 1, aiAssistedCommittedLines: 70, totalCommittedLines: 430, aiCodeSurvivalRate: 0.55, bugbotHighFindings: 0, bugbotMediumFindings: 1, bugbotLowFindings: 1, ciFailureRate: 0.11, reworkPrs: 0, productionDeployments: 0, securityScanFailures: 0, reviewerCommentCount: 4, avgPrCycleTimeHours: 25 },
      { cursorSpendUsd: 33, agentRuns: 15, premiumModelUsagePct: 0.15, prsOpened: 2, prsMerged: 1, aiAssistedCommittedLines: 58, totalCommittedLines: 400, aiCodeSurvivalRate: 0.58, bugbotHighFindings: 0, bugbotMediumFindings: 0, bugbotLowFindings: 1, ciFailureRate: 0.1, reworkPrs: 0, productionDeployments: 0, securityScanFailures: 0, reviewerCommentCount: 3, avgPrCycleTimeHours: 24 },
    ],
  },

  // ---- Elliot Vega — Coach (high AI volume, mixed quality, large PRs) ----
  {
    developerId: "dev-elliot-vega",
    weeks: [
      { cursorSpendUsd: 220, agentRuns: 112, premiumModelUsagePct: 0.59, prsOpened: 6, prsMerged: 3, aiAssistedCommittedLines: 1180, totalCommittedLines: 1620, aiCodeSurvivalRate: 0.5, bugbotHighFindings: 3, bugbotMediumFindings: 5, bugbotLowFindings: 6, ciFailureRate: 0.22, reworkPrs: 2, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 24, avgPrCycleTimeHours: 38 },
      { cursorSpendUsd: 240, agentRuns: 120, premiumModelUsagePct: 0.61, prsOpened: 7, prsMerged: 3, aiAssistedCommittedLines: 1280, totalCommittedLines: 1740, aiCodeSurvivalRate: 0.46, bugbotHighFindings: 4, bugbotMediumFindings: 4, bugbotLowFindings: 7, ciFailureRate: 0.24, reworkPrs: 2, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 28, avgPrCycleTimeHours: 42 },
      { cursorSpendUsd: 215, agentRuns: 108, premiumModelUsagePct: 0.58, prsOpened: 5, prsMerged: 2, aiAssistedCommittedLines: 1090, totalCommittedLines: 1520, aiCodeSurvivalRate: 0.43, bugbotHighFindings: 3, bugbotMediumFindings: 5, bugbotLowFindings: 6, ciFailureRate: 0.2, reworkPrs: 1, productionDeployments: 0, securityScanFailures: 0, reviewerCommentCount: 22, avgPrCycleTimeHours: 40 },
      { cursorSpendUsd: 250, agentRuns: 124, premiumModelUsagePct: 0.62, prsOpened: 6, prsMerged: 3, aiAssistedCommittedLines: 1330, totalCommittedLines: 1800, aiCodeSurvivalRate: 0.5, bugbotHighFindings: 3, bugbotMediumFindings: 5, bugbotLowFindings: 7, ciFailureRate: 0.23, reworkPrs: 2, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 26, avgPrCycleTimeHours: 41 },
      { cursorSpendUsd: 235, agentRuns: 117, premiumModelUsagePct: 0.6, prsOpened: 6, prsMerged: 3, aiAssistedCommittedLines: 1240, totalCommittedLines: 1690, aiCodeSurvivalRate: 0.48, bugbotHighFindings: 3, bugbotMediumFindings: 4, bugbotLowFindings: 6, ciFailureRate: 0.22, reworkPrs: 2, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 25, avgPrCycleTimeHours: 39 },
      { cursorSpendUsd: 245, agentRuns: 122, premiumModelUsagePct: 0.61, prsOpened: 7, prsMerged: 3, aiAssistedCommittedLines: 1300, totalCommittedLines: 1770, aiCodeSurvivalRate: 0.47, bugbotHighFindings: 4, bugbotMediumFindings: 5, bugbotLowFindings: 7, ciFailureRate: 0.25, reworkPrs: 2, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 27, avgPrCycleTimeHours: 43 },
      { cursorSpendUsd: 230, agentRuns: 115, premiumModelUsagePct: 0.6, prsOpened: 6, prsMerged: 3, aiAssistedCommittedLines: 1220, totalCommittedLines: 1680, aiCodeSurvivalRate: 0.48, bugbotHighFindings: 3, bugbotMediumFindings: 5, bugbotLowFindings: 6, ciFailureRate: 0.22, reworkPrs: 2, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 25, avgPrCycleTimeHours: 40 },
      { cursorSpendUsd: 240, agentRuns: 120, premiumModelUsagePct: 0.61, prsOpened: 7, prsMerged: 4, aiAssistedCommittedLines: 1290, totalCommittedLines: 1750, aiCodeSurvivalRate: 0.52, bugbotHighFindings: 3, bugbotMediumFindings: 5, bugbotLowFindings: 7, ciFailureRate: 0.21, reworkPrs: 1, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 26, avgPrCycleTimeHours: 39 },
    ],
  },

  // ---- Finley Brooks — Improving after coaching ----
  // Starts as Expensive churn / Coach risk in early weeks, becomes Productive by W8.
  {
    developerId: "dev-finley-brooks",
    weeks: [
      { cursorSpendUsd: 420, agentRuns: 160, premiumModelUsagePct: 0.86, prsOpened: 6, prsMerged: 1, aiAssistedCommittedLines: 1340, totalCommittedLines: 1780, aiCodeSurvivalRate: 0.34, bugbotHighFindings: 4, bugbotMediumFindings: 5, bugbotLowFindings: 6, ciFailureRate: 0.38, reworkPrs: 3, productionDeployments: 0, securityScanFailures: 1, reviewerCommentCount: 31, avgPrCycleTimeHours: 58 },
      { cursorSpendUsd: 380, agentRuns: 148, premiumModelUsagePct: 0.78, prsOpened: 6, prsMerged: 2, aiAssistedCommittedLines: 1180, totalCommittedLines: 1590, aiCodeSurvivalRate: 0.4, bugbotHighFindings: 3, bugbotMediumFindings: 5, bugbotLowFindings: 5, ciFailureRate: 0.31, reworkPrs: 2, productionDeployments: 0, securityScanFailures: 0, reviewerCommentCount: 26, avgPrCycleTimeHours: 50 },
      { cursorSpendUsd: 340, agentRuns: 136, premiumModelUsagePct: 0.7, prsOpened: 5, prsMerged: 2, aiAssistedCommittedLines: 1020, totalCommittedLines: 1430, aiCodeSurvivalRate: 0.48, bugbotHighFindings: 2, bugbotMediumFindings: 4, bugbotLowFindings: 5, ciFailureRate: 0.24, reworkPrs: 1, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 22, avgPrCycleTimeHours: 42 },
      { cursorSpendUsd: 290, agentRuns: 118, premiumModelUsagePct: 0.62, prsOpened: 5, prsMerged: 3, aiAssistedCommittedLines: 880, totalCommittedLines: 1280, aiCodeSurvivalRate: 0.58, bugbotHighFindings: 2, bugbotMediumFindings: 3, bugbotLowFindings: 4, ciFailureRate: 0.19, reworkPrs: 1, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 18, avgPrCycleTimeHours: 33 },
      { cursorSpendUsd: 260, agentRuns: 108, premiumModelUsagePct: 0.55, prsOpened: 5, prsMerged: 3, aiAssistedCommittedLines: 780, totalCommittedLines: 1180, aiCodeSurvivalRate: 0.65, bugbotHighFindings: 1, bugbotMediumFindings: 3, bugbotLowFindings: 4, ciFailureRate: 0.15, reworkPrs: 1, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 15, avgPrCycleTimeHours: 28 },
      { cursorSpendUsd: 240, agentRuns: 102, premiumModelUsagePct: 0.5, prsOpened: 5, prsMerged: 4, aiAssistedCommittedLines: 720, totalCommittedLines: 1110, aiCodeSurvivalRate: 0.72, bugbotHighFindings: 1, bugbotMediumFindings: 2, bugbotLowFindings: 3, ciFailureRate: 0.12, reworkPrs: 0, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 12, avgPrCycleTimeHours: 22 },
      { cursorSpendUsd: 215, agentRuns: 94, premiumModelUsagePct: 0.45, prsOpened: 5, prsMerged: 4, aiAssistedCommittedLines: 670, totalCommittedLines: 1050, aiCodeSurvivalRate: 0.78, bugbotHighFindings: 1, bugbotMediumFindings: 2, bugbotLowFindings: 3, ciFailureRate: 0.1, reworkPrs: 0, productionDeployments: 2, securityScanFailures: 0, reviewerCommentCount: 11, avgPrCycleTimeHours: 19 },
      { cursorSpendUsd: 205, agentRuns: 90, premiumModelUsagePct: 0.42, prsOpened: 5, prsMerged: 5, aiAssistedCommittedLines: 640, totalCommittedLines: 1010, aiCodeSurvivalRate: 0.82, bugbotHighFindings: 0, bugbotMediumFindings: 2, bugbotLowFindings: 3, ciFailureRate: 0.08, reworkPrs: 0, productionDeployments: 2, securityScanFailures: 0, reviewerCommentCount: 10, avgPrCycleTimeHours: 17 },
    ],
  },

  // ---- Jordan Vale — Investigate: high AI volume, low survival ----
  // High AI-assisted line output is not converting into merged code. Low
  // AI Code Survival Rate (~0.41) flags an experimentation pattern that
  // is not landing — investigate prompt workflow, scoping, repo patterns.
  {
    developerId: "dev-jordan-vale",
    weeks: [
      { cursorSpendUsd: 165, agentRuns: 64, premiumModelUsagePct: 0.55, prsOpened: 4, prsMerged: 2, aiAssistedCommittedLines: 800, totalCommittedLines: 1180, aiCodeSurvivalRate: 0.42, bugbotHighFindings: 2, bugbotMediumFindings: 3, bugbotLowFindings: 4, ciFailureRate: 0.16, reworkPrs: 1, productionDeployments: 0, securityScanFailures: 0, reviewerCommentCount: 16, avgPrCycleTimeHours: 32 },
      { cursorSpendUsd: 175, agentRuns: 67, premiumModelUsagePct: 0.58, prsOpened: 4, prsMerged: 2, aiAssistedCommittedLines: 845, totalCommittedLines: 1240, aiCodeSurvivalRate: 0.4, bugbotHighFindings: 2, bugbotMediumFindings: 4, bugbotLowFindings: 4, ciFailureRate: 0.18, reworkPrs: 1, productionDeployments: 0, securityScanFailures: 0, reviewerCommentCount: 18, avgPrCycleTimeHours: 34 },
      { cursorSpendUsd: 160, agentRuns: 62, premiumModelUsagePct: 0.54, prsOpened: 4, prsMerged: 2, aiAssistedCommittedLines: 790, totalCommittedLines: 1170, aiCodeSurvivalRate: 0.41, bugbotHighFindings: 1, bugbotMediumFindings: 3, bugbotLowFindings: 4, ciFailureRate: 0.15, reworkPrs: 1, productionDeployments: 0, securityScanFailures: 0, reviewerCommentCount: 15, avgPrCycleTimeHours: 31 },
      { cursorSpendUsd: 185, agentRuns: 70, premiumModelUsagePct: 0.6, prsOpened: 5, prsMerged: 3, aiAssistedCommittedLines: 860, totalCommittedLines: 1260, aiCodeSurvivalRate: 0.43, bugbotHighFindings: 2, bugbotMediumFindings: 3, bugbotLowFindings: 5, ciFailureRate: 0.17, reworkPrs: 1, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 19, avgPrCycleTimeHours: 33 },
      { cursorSpendUsd: 170, agentRuns: 65, premiumModelUsagePct: 0.57, prsOpened: 4, prsMerged: 2, aiAssistedCommittedLines: 810, totalCommittedLines: 1200, aiCodeSurvivalRate: 0.4, bugbotHighFindings: 2, bugbotMediumFindings: 3, bugbotLowFindings: 4, ciFailureRate: 0.16, reworkPrs: 1, productionDeployments: 0, securityScanFailures: 0, reviewerCommentCount: 17, avgPrCycleTimeHours: 32 },
      { cursorSpendUsd: 180, agentRuns: 68, premiumModelUsagePct: 0.59, prsOpened: 5, prsMerged: 3, aiAssistedCommittedLines: 855, totalCommittedLines: 1255, aiCodeSurvivalRate: 0.42, bugbotHighFindings: 2, bugbotMediumFindings: 3, bugbotLowFindings: 5, ciFailureRate: 0.17, reworkPrs: 1, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 18, avgPrCycleTimeHours: 33 },
      { cursorSpendUsd: 168, agentRuns: 65, premiumModelUsagePct: 0.56, prsOpened: 4, prsMerged: 2, aiAssistedCommittedLines: 800, totalCommittedLines: 1185, aiCodeSurvivalRate: 0.41, bugbotHighFindings: 2, bugbotMediumFindings: 3, bugbotLowFindings: 4, ciFailureRate: 0.16, reworkPrs: 1, productionDeployments: 0, securityScanFailures: 0, reviewerCommentCount: 16, avgPrCycleTimeHours: 32 },
      { cursorSpendUsd: 178, agentRuns: 68, premiumModelUsagePct: 0.58, prsOpened: 4, prsMerged: 2, aiAssistedCommittedLines: 840, totalCommittedLines: 1230, aiCodeSurvivalRate: 0.42, bugbotHighFindings: 2, bugbotMediumFindings: 3, bugbotLowFindings: 4, ciFailureRate: 0.17, reworkPrs: 1, productionDeployments: 0, securityScanFailures: 0, reviewerCommentCount: 17, avgPrCycleTimeHours: 33 },
    ],
  },

  // ---- Morgan Ellis — Efficient productive ----
  {
    developerId: "dev-morgan-ellis",
    weeks: [
      { cursorSpendUsd: 85, agentRuns: 36, premiumModelUsagePct: 0.26, prsOpened: 4, prsMerged: 4, aiAssistedCommittedLines: 220, totalCommittedLines: 720, aiCodeSurvivalRate: 0.86, bugbotHighFindings: 0, bugbotMediumFindings: 1, bugbotLowFindings: 2, ciFailureRate: 0.05, reworkPrs: 0, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 7, avgPrCycleTimeHours: 12 },
      { cursorSpendUsd: 95, agentRuns: 40, premiumModelUsagePct: 0.28, prsOpened: 5, prsMerged: 4, aiAssistedCommittedLines: 245, totalCommittedLines: 770, aiCodeSurvivalRate: 0.85, bugbotHighFindings: 0, bugbotMediumFindings: 1, bugbotLowFindings: 2, ciFailureRate: 0.06, reworkPrs: 0, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 7, avgPrCycleTimeHours: 11 },
      { cursorSpendUsd: 90, agentRuns: 38, premiumModelUsagePct: 0.27, prsOpened: 4, prsMerged: 4, aiAssistedCommittedLines: 235, totalCommittedLines: 740, aiCodeSurvivalRate: 0.87, bugbotHighFindings: 0, bugbotMediumFindings: 0, bugbotLowFindings: 1, ciFailureRate: 0.05, reworkPrs: 0, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 6, avgPrCycleTimeHours: 11 },
      { cursorSpendUsd: 100, agentRuns: 42, premiumModelUsagePct: 0.29, prsOpened: 5, prsMerged: 5, aiAssistedCommittedLines: 260, totalCommittedLines: 800, aiCodeSurvivalRate: 0.88, bugbotHighFindings: 0, bugbotMediumFindings: 1, bugbotLowFindings: 2, ciFailureRate: 0.05, reworkPrs: 0, productionDeployments: 2, securityScanFailures: 0, reviewerCommentCount: 8, avgPrCycleTimeHours: 10 },
      { cursorSpendUsd: 92, agentRuns: 39, premiumModelUsagePct: 0.28, prsOpened: 4, prsMerged: 4, aiAssistedCommittedLines: 240, totalCommittedLines: 750, aiCodeSurvivalRate: 0.86, bugbotHighFindings: 0, bugbotMediumFindings: 1, bugbotLowFindings: 2, ciFailureRate: 0.05, reworkPrs: 0, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 7, avgPrCycleTimeHours: 11 },
      { cursorSpendUsd: 98, agentRuns: 41, premiumModelUsagePct: 0.29, prsOpened: 5, prsMerged: 4, aiAssistedCommittedLines: 255, totalCommittedLines: 790, aiCodeSurvivalRate: 0.85, bugbotHighFindings: 0, bugbotMediumFindings: 0, bugbotLowFindings: 1, ciFailureRate: 0.05, reworkPrs: 0, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 7, avgPrCycleTimeHours: 11 },
      { cursorSpendUsd: 88, agentRuns: 37, premiumModelUsagePct: 0.27, prsOpened: 4, prsMerged: 4, aiAssistedCommittedLines: 225, totalCommittedLines: 730, aiCodeSurvivalRate: 0.86, bugbotHighFindings: 0, bugbotMediumFindings: 1, bugbotLowFindings: 2, ciFailureRate: 0.05, reworkPrs: 0, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 6, avgPrCycleTimeHours: 12 },
      { cursorSpendUsd: 102, agentRuns: 43, premiumModelUsagePct: 0.3, prsOpened: 5, prsMerged: 5, aiAssistedCommittedLines: 265, totalCommittedLines: 810, aiCodeSurvivalRate: 0.88, bugbotHighFindings: 0, bugbotMediumFindings: 1, bugbotLowFindings: 2, ciFailureRate: 0.05, reworkPrs: 0, productionDeployments: 2, securityScanFailures: 0, reviewerCommentCount: 8, avgPrCycleTimeHours: 10 },
    ],
  },

  // ---- Riley Quinn — Investigate (security risk) ----
  {
    developerId: "dev-riley-quinn",
    weeks: [
      { cursorSpendUsd: 140, agentRuns: 55, premiumModelUsagePct: 0.42, prsOpened: 5, prsMerged: 4, aiAssistedCommittedLines: 360, totalCommittedLines: 880, aiCodeSurvivalRate: 0.78, bugbotHighFindings: 1, bugbotMediumFindings: 2, bugbotLowFindings: 3, ciFailureRate: 0.1, reworkPrs: 0, productionDeployments: 1, securityScanFailures: 2, reviewerCommentCount: 14, avgPrCycleTimeHours: 22 },
      { cursorSpendUsd: 150, agentRuns: 58, premiumModelUsagePct: 0.44, prsOpened: 6, prsMerged: 4, aiAssistedCommittedLines: 385, totalCommittedLines: 920, aiCodeSurvivalRate: 0.76, bugbotHighFindings: 1, bugbotMediumFindings: 2, bugbotLowFindings: 3, ciFailureRate: 0.11, reworkPrs: 1, productionDeployments: 1, securityScanFailures: 3, reviewerCommentCount: 16, avgPrCycleTimeHours: 24 },
      { cursorSpendUsd: 135, agentRuns: 54, premiumModelUsagePct: 0.42, prsOpened: 5, prsMerged: 4, aiAssistedCommittedLines: 350, totalCommittedLines: 860, aiCodeSurvivalRate: 0.79, bugbotHighFindings: 1, bugbotMediumFindings: 2, bugbotLowFindings: 3, ciFailureRate: 0.1, reworkPrs: 0, productionDeployments: 1, securityScanFailures: 2, reviewerCommentCount: 14, avgPrCycleTimeHours: 22 },
      { cursorSpendUsd: 155, agentRuns: 60, premiumModelUsagePct: 0.45, prsOpened: 6, prsMerged: 5, aiAssistedCommittedLines: 395, totalCommittedLines: 940, aiCodeSurvivalRate: 0.81, bugbotHighFindings: 1, bugbotMediumFindings: 2, bugbotLowFindings: 3, ciFailureRate: 0.1, reworkPrs: 1, productionDeployments: 1, securityScanFailures: 2, reviewerCommentCount: 15, avgPrCycleTimeHours: 23 },
      { cursorSpendUsd: 145, agentRuns: 57, premiumModelUsagePct: 0.43, prsOpened: 5, prsMerged: 4, aiAssistedCommittedLines: 375, totalCommittedLines: 900, aiCodeSurvivalRate: 0.78, bugbotHighFindings: 1, bugbotMediumFindings: 2, bugbotLowFindings: 3, ciFailureRate: 0.11, reworkPrs: 0, productionDeployments: 1, securityScanFailures: 3, reviewerCommentCount: 15, avgPrCycleTimeHours: 23 },
      { cursorSpendUsd: 158, agentRuns: 61, premiumModelUsagePct: 0.45, prsOpened: 6, prsMerged: 5, aiAssistedCommittedLines: 400, totalCommittedLines: 950, aiCodeSurvivalRate: 0.8, bugbotHighFindings: 1, bugbotMediumFindings: 2, bugbotLowFindings: 3, ciFailureRate: 0.1, reworkPrs: 1, productionDeployments: 1, securityScanFailures: 2, reviewerCommentCount: 16, avgPrCycleTimeHours: 23 },
      { cursorSpendUsd: 142, agentRuns: 56, premiumModelUsagePct: 0.43, prsOpened: 5, prsMerged: 4, aiAssistedCommittedLines: 370, totalCommittedLines: 890, aiCodeSurvivalRate: 0.78, bugbotHighFindings: 1, bugbotMediumFindings: 2, bugbotLowFindings: 3, ciFailureRate: 0.1, reworkPrs: 0, productionDeployments: 1, securityScanFailures: 2, reviewerCommentCount: 14, avgPrCycleTimeHours: 22 },
      { cursorSpendUsd: 160, agentRuns: 62, premiumModelUsagePct: 0.46, prsOpened: 6, prsMerged: 5, aiAssistedCommittedLines: 405, totalCommittedLines: 960, aiCodeSurvivalRate: 0.81, bugbotHighFindings: 1, bugbotMediumFindings: 2, bugbotLowFindings: 3, ciFailureRate: 0.1, reworkPrs: 1, productionDeployments: 1, securityScanFailures: 3, reviewerCommentCount: 16, avgPrCycleTimeHours: 23 },
    ],
  },

  // ---- Taylor Knox — Control / optimize model usage ----
  // High premium-model usage but average quality. Spends a lot in premium models.
  {
    developerId: "dev-taylor-knox",
    weeks: [
      { cursorSpendUsd: 340, agentRuns: 108, premiumModelUsagePct: 0.92, prsOpened: 4, prsMerged: 3, aiAssistedCommittedLines: 720, totalCommittedLines: 1180, aiCodeSurvivalRate: 0.65, bugbotHighFindings: 2, bugbotMediumFindings: 4, bugbotLowFindings: 5, ciFailureRate: 0.14, reworkPrs: 1, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 18, avgPrCycleTimeHours: 26 },
      { cursorSpendUsd: 360, agentRuns: 114, premiumModelUsagePct: 0.93, prsOpened: 5, prsMerged: 3, aiAssistedCommittedLines: 770, totalCommittedLines: 1240, aiCodeSurvivalRate: 0.62, bugbotHighFindings: 2, bugbotMediumFindings: 4, bugbotLowFindings: 5, ciFailureRate: 0.15, reworkPrs: 1, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 19, avgPrCycleTimeHours: 28 },
      { cursorSpendUsd: 350, agentRuns: 110, premiumModelUsagePct: 0.92, prsOpened: 4, prsMerged: 3, aiAssistedCommittedLines: 740, totalCommittedLines: 1200, aiCodeSurvivalRate: 0.64, bugbotHighFindings: 2, bugbotMediumFindings: 4, bugbotLowFindings: 5, ciFailureRate: 0.14, reworkPrs: 1, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 18, avgPrCycleTimeHours: 27 },
      { cursorSpendUsd: 380, agentRuns: 120, premiumModelUsagePct: 0.94, prsOpened: 5, prsMerged: 4, aiAssistedCommittedLines: 810, totalCommittedLines: 1290, aiCodeSurvivalRate: 0.68, bugbotHighFindings: 2, bugbotMediumFindings: 3, bugbotLowFindings: 5, ciFailureRate: 0.13, reworkPrs: 1, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 20, avgPrCycleTimeHours: 26 },
      { cursorSpendUsd: 355, agentRuns: 112, premiumModelUsagePct: 0.93, prsOpened: 4, prsMerged: 3, aiAssistedCommittedLines: 745, totalCommittedLines: 1210, aiCodeSurvivalRate: 0.63, bugbotHighFindings: 2, bugbotMediumFindings: 4, bugbotLowFindings: 5, ciFailureRate: 0.14, reworkPrs: 1, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 19, avgPrCycleTimeHours: 27 },
      { cursorSpendUsd: 370, agentRuns: 117, premiumModelUsagePct: 0.93, prsOpened: 5, prsMerged: 3, aiAssistedCommittedLines: 785, totalCommittedLines: 1270, aiCodeSurvivalRate: 0.63, bugbotHighFindings: 2, bugbotMediumFindings: 4, bugbotLowFindings: 5, ciFailureRate: 0.15, reworkPrs: 1, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 19, avgPrCycleTimeHours: 27 },
      { cursorSpendUsd: 345, agentRuns: 110, premiumModelUsagePct: 0.92, prsOpened: 4, prsMerged: 3, aiAssistedCommittedLines: 735, totalCommittedLines: 1195, aiCodeSurvivalRate: 0.64, bugbotHighFindings: 2, bugbotMediumFindings: 4, bugbotLowFindings: 5, ciFailureRate: 0.14, reworkPrs: 1, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 18, avgPrCycleTimeHours: 26 },
      { cursorSpendUsd: 375, agentRuns: 119, premiumModelUsagePct: 0.94, prsOpened: 5, prsMerged: 4, aiAssistedCommittedLines: 800, totalCommittedLines: 1280, aiCodeSurvivalRate: 0.67, bugbotHighFindings: 2, bugbotMediumFindings: 3, bugbotLowFindings: 5, ciFailureRate: 0.13, reworkPrs: 1, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 19, avgPrCycleTimeHours: 26 },
    ],
  },

  // ---- Cameron Lee — Expand enablement ----
  {
    developerId: "dev-cameron-lee",
    weeks: [
      { cursorSpendUsd: 195, agentRuns: 76, premiumModelUsagePct: 0.55, prsOpened: 6, prsMerged: 5, aiAssistedCommittedLines: 520, totalCommittedLines: 980, aiCodeSurvivalRate: 0.83, bugbotHighFindings: 0, bugbotMediumFindings: 1, bugbotLowFindings: 3, ciFailureRate: 0.06, reworkPrs: 0, productionDeployments: 2, securityScanFailures: 0, reviewerCommentCount: 11, avgPrCycleTimeHours: 14 },
      { cursorSpendUsd: 210, agentRuns: 82, premiumModelUsagePct: 0.57, prsOpened: 7, prsMerged: 6, aiAssistedCommittedLines: 560, totalCommittedLines: 1040, aiCodeSurvivalRate: 0.85, bugbotHighFindings: 1, bugbotMediumFindings: 1, bugbotLowFindings: 3, ciFailureRate: 0.07, reworkPrs: 0, productionDeployments: 2, securityScanFailures: 0, reviewerCommentCount: 13, avgPrCycleTimeHours: 13 },
      { cursorSpendUsd: 200, agentRuns: 78, premiumModelUsagePct: 0.55, prsOpened: 6, prsMerged: 5, aiAssistedCommittedLines: 530, totalCommittedLines: 990, aiCodeSurvivalRate: 0.84, bugbotHighFindings: 0, bugbotMediumFindings: 1, bugbotLowFindings: 3, ciFailureRate: 0.06, reworkPrs: 0, productionDeployments: 2, securityScanFailures: 0, reviewerCommentCount: 12, avgPrCycleTimeHours: 14 },
      { cursorSpendUsd: 225, agentRuns: 86, premiumModelUsagePct: 0.58, prsOpened: 7, prsMerged: 6, aiAssistedCommittedLines: 590, totalCommittedLines: 1080, aiCodeSurvivalRate: 0.86, bugbotHighFindings: 1, bugbotMediumFindings: 2, bugbotLowFindings: 3, ciFailureRate: 0.07, reworkPrs: 0, productionDeployments: 2, securityScanFailures: 0, reviewerCommentCount: 14, avgPrCycleTimeHours: 13 },
      { cursorSpendUsd: 215, agentRuns: 84, premiumModelUsagePct: 0.57, prsOpened: 6, prsMerged: 5, aiAssistedCommittedLines: 570, totalCommittedLines: 1050, aiCodeSurvivalRate: 0.84, bugbotHighFindings: 0, bugbotMediumFindings: 1, bugbotLowFindings: 3, ciFailureRate: 0.06, reworkPrs: 0, productionDeployments: 2, securityScanFailures: 0, reviewerCommentCount: 13, avgPrCycleTimeHours: 14 },
      { cursorSpendUsd: 230, agentRuns: 88, premiumModelUsagePct: 0.58, prsOpened: 7, prsMerged: 6, aiAssistedCommittedLines: 600, totalCommittedLines: 1090, aiCodeSurvivalRate: 0.86, bugbotHighFindings: 1, bugbotMediumFindings: 1, bugbotLowFindings: 3, ciFailureRate: 0.07, reworkPrs: 0, productionDeployments: 2, securityScanFailures: 0, reviewerCommentCount: 14, avgPrCycleTimeHours: 13 },
      { cursorSpendUsd: 205, agentRuns: 80, premiumModelUsagePct: 0.56, prsOpened: 6, prsMerged: 5, aiAssistedCommittedLines: 545, totalCommittedLines: 1010, aiCodeSurvivalRate: 0.85, bugbotHighFindings: 0, bugbotMediumFindings: 1, bugbotLowFindings: 3, ciFailureRate: 0.06, reworkPrs: 0, productionDeployments: 2, securityScanFailures: 0, reviewerCommentCount: 12, avgPrCycleTimeHours: 14 },
      { cursorSpendUsd: 235, agentRuns: 90, premiumModelUsagePct: 0.59, prsOpened: 7, prsMerged: 6, aiAssistedCommittedLines: 610, totalCommittedLines: 1100, aiCodeSurvivalRate: 0.87, bugbotHighFindings: 1, bugbotMediumFindings: 1, bugbotLowFindings: 3, ciFailureRate: 0.07, reworkPrs: 0, productionDeployments: 3, securityScanFailures: 0, reviewerCommentCount: 15, avgPrCycleTimeHours: 12 },
    ],
  },

  // ---- Parker Hayes — New user / onboarding ramp ----
  {
    developerId: "dev-parker-hayes",
    weeks: [
      { cursorSpendUsd: 18, agentRuns: 8, premiumModelUsagePct: 0.1, prsOpened: 1, prsMerged: 0, aiAssistedCommittedLines: 30, totalCommittedLines: 280, aiCodeSurvivalRate: 0, bugbotHighFindings: 0, bugbotMediumFindings: 0, bugbotLowFindings: 1, ciFailureRate: 0.12, reworkPrs: 0, productionDeployments: 0, securityScanFailures: 0, reviewerCommentCount: 4, avgPrCycleTimeHours: 28 },
      { cursorSpendUsd: 28, agentRuns: 13, premiumModelUsagePct: 0.14, prsOpened: 1, prsMerged: 0, aiAssistedCommittedLines: 50, totalCommittedLines: 320, aiCodeSurvivalRate: 0, bugbotHighFindings: 0, bugbotMediumFindings: 0, bugbotLowFindings: 1, ciFailureRate: 0.11, reworkPrs: 0, productionDeployments: 0, securityScanFailures: 0, reviewerCommentCount: 4, avgPrCycleTimeHours: 26 },
      { cursorSpendUsd: 45, agentRuns: 19, premiumModelUsagePct: 0.18, prsOpened: 2, prsMerged: 1, aiAssistedCommittedLines: 80, totalCommittedLines: 410, aiCodeSurvivalRate: 0.55, bugbotHighFindings: 0, bugbotMediumFindings: 1, bugbotLowFindings: 1, ciFailureRate: 0.1, reworkPrs: 0, productionDeployments: 0, securityScanFailures: 0, reviewerCommentCount: 5, avgPrCycleTimeHours: 22 },
      { cursorSpendUsd: 60, agentRuns: 26, premiumModelUsagePct: 0.22, prsOpened: 2, prsMerged: 1, aiAssistedCommittedLines: 130, totalCommittedLines: 470, aiCodeSurvivalRate: 0.6, bugbotHighFindings: 0, bugbotMediumFindings: 1, bugbotLowFindings: 1, ciFailureRate: 0.09, reworkPrs: 0, productionDeployments: 0, securityScanFailures: 0, reviewerCommentCount: 5, avgPrCycleTimeHours: 20 },
      { cursorSpendUsd: 75, agentRuns: 32, premiumModelUsagePct: 0.26, prsOpened: 3, prsMerged: 2, aiAssistedCommittedLines: 175, totalCommittedLines: 540, aiCodeSurvivalRate: 0.7, bugbotHighFindings: 0, bugbotMediumFindings: 1, bugbotLowFindings: 2, ciFailureRate: 0.08, reworkPrs: 0, productionDeployments: 0, securityScanFailures: 0, reviewerCommentCount: 6, avgPrCycleTimeHours: 18 },
      { cursorSpendUsd: 85, agentRuns: 36, premiumModelUsagePct: 0.28, prsOpened: 3, prsMerged: 2, aiAssistedCommittedLines: 210, totalCommittedLines: 600, aiCodeSurvivalRate: 0.72, bugbotHighFindings: 0, bugbotMediumFindings: 1, bugbotLowFindings: 2, ciFailureRate: 0.07, reworkPrs: 0, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 7, avgPrCycleTimeHours: 17 },
      { cursorSpendUsd: 95, agentRuns: 41, premiumModelUsagePct: 0.3, prsOpened: 4, prsMerged: 3, aiAssistedCommittedLines: 245, totalCommittedLines: 660, aiCodeSurvivalRate: 0.75, bugbotHighFindings: 0, bugbotMediumFindings: 1, bugbotLowFindings: 2, ciFailureRate: 0.07, reworkPrs: 0, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 8, avgPrCycleTimeHours: 16 },
      { cursorSpendUsd: 108, agentRuns: 45, premiumModelUsagePct: 0.32, prsOpened: 4, prsMerged: 3, aiAssistedCommittedLines: 270, totalCommittedLines: 700, aiCodeSurvivalRate: 0.78, bugbotHighFindings: 0, bugbotMediumFindings: 1, bugbotLowFindings: 2, ciFailureRate: 0.07, reworkPrs: 0, productionDeployments: 1, securityScanFailures: 0, reviewerCommentCount: 8, avgPrCycleTimeHours: 15 },
    ],
  },
];

/**
 * Expand the compact archetypes above into fully-normalized DeveloperWeeklyMetric
 * rows.
 *
 * Generation strategy:
 *   1. Compute each week's Quality Score from the per-week formula.
 *   2. Compute developer-level *windowed* aggregates (total spend, total
 *      merged PRs, avg quality, etc.).
 *   3. Run `classifyDeveloper` once at the windowed scope. Its thresholds
 *      ($1,500 spend, 8 merged PRs) are designed for the full window —
 *      applying them per-week would force almost every row into "Coach".
 *   4. Stamp the resulting bucket onto every week of that developer, so
 *      per-week views, scatter plots, and team rollups stay coherent with
 *      the storyline in the PRD.
 */
export const mockDeveloperWeeklyMetrics: DeveloperWeeklyMetric[] = ARCHETYPES.flatMap(
  (archetype) => {
    const identity = mockIdentityMap.find((id) => id.developerId === archetype.developerId);
    if (!identity) {
      throw new Error(
        `No identity record for ${archetype.developerId}. Add it to identityMap.ts.`,
      );
    }
    if (archetype.weeks.length !== WEEKS.length) {
      throw new Error(
        `Archetype ${archetype.developerId} has ${archetype.weeks.length} weeks; expected ${WEEKS.length}.`,
      );
    }

    // Pre-compute per-week quality scores so we can both stamp them onto
    // the row and average them at the window level.
    const perWeekQualityScores = archetype.weeks.map((week) => {
      const mergeRate = calculateMergeRate(week.prsOpened, week.prsMerged);
      return qualityScoreOnly({
        bugbotHighFindings: week.bugbotHighFindings,
        bugbotMediumFindings: week.bugbotMediumFindings,
        bugbotLowFindings: week.bugbotLowFindings,
        ciFailureRate: week.ciFailureRate,
        reworkPrs: week.reworkPrs,
        securityScanFailures: week.securityScanFailures,
        reviewerCommentCount: week.reviewerCommentCount,
        productionDeployments: week.productionDeployments,
        mergeRate,
      });
    });

    // Windowed aggregates used by `classifyDeveloper`.
    const totalSpendUsd = archetype.weeks.reduce((acc, w) => acc + w.cursorSpendUsd, 0);
    const totalPrsOpened = archetype.weeks.reduce((acc, w) => acc + w.prsOpened, 0);
    const totalPrsMerged = archetype.weeks.reduce((acc, w) => acc + w.prsMerged, 0);
    const totalAiLines = archetype.weeks.reduce((acc, w) => acc + w.aiAssistedCommittedLines, 0);
    const totalAgentRuns = archetype.weeks.reduce((acc, w) => acc + w.agentRuns, 0);
    const totalProdDeploys = archetype.weeks.reduce((acc, w) => acc + w.productionDeployments, 0);
    const totalBugbotHigh = archetype.weeks.reduce((acc, w) => acc + w.bugbotHighFindings, 0);
    const totalReworkPrs = archetype.weeks.reduce((acc, w) => acc + w.reworkPrs, 0);
    const totalSecurityFailures = archetype.weeks.reduce((acc, w) => acc + w.securityScanFailures, 0);
    const avgCiFailureRate = average(archetype.weeks.map((w) => w.ciFailureRate));
    const avgPremiumModelUsage = average(archetype.weeks.map((w) => w.premiumModelUsagePct));
    const avgAiCodeSurvivalRate = average(archetype.weeks.map((w) => w.aiCodeSurvivalRate));
    const avgQualityScore = average(perWeekQualityScores);
    const windowMergeRate = calculateMergeRate(totalPrsOpened, totalPrsMerged);

    const classification = classifyDeveloper({
      cursorSpendUsd: totalSpendUsd,
      prsMerged: totalPrsMerged,
      qualityScore: avgQualityScore,
      productionDeployments: totalProdDeploys,
      ciFailureRate: avgCiFailureRate,
      bugbotHighFindings: totalBugbotHigh,
      reworkPrs: totalReworkPrs,
      agentRuns: totalAgentRuns,
      aiAssistedCommittedLines: totalAiLines,
      aiCodeSurvivalRate: avgAiCodeSurvivalRate,
      securityScanFailures: totalSecurityFailures,
      premiumModelUsagePct: avgPremiumModelUsage,
      mergeRate: windowMergeRate,
    });

    return archetype.weeks.map((week, weekIdx) => {
      const mergeRate = calculateMergeRate(week.prsOpened, week.prsMerged);
      const qualityScore = perWeekQualityScores[weekIdx];
      const spendPerMergedPr = calculateSpendPerMergedPr(week.cursorSpendUsd, week.prsMerged);

      return {
        weekStart: WEEKS[weekIdx],
        developerId: archetype.developerId,
        developerName: identity.displayName,
        developerEmail: identity.cursorUserEmail,
        team: identity.team,
        cursorSpendUsd: week.cursorSpendUsd,
        agentRuns: week.agentRuns,
        premiumModelUsagePct: week.premiumModelUsagePct,
        prsOpened: week.prsOpened,
        prsMerged: week.prsMerged,
        mergeRate,
        aiAssistedCommittedLines: week.aiAssistedCommittedLines,
        totalCommittedLines: week.totalCommittedLines,
        aiCodeSurvivalRate: week.aiCodeSurvivalRate,
        bugbotHighFindings: week.bugbotHighFindings,
        bugbotMediumFindings: week.bugbotMediumFindings,
        bugbotLowFindings: week.bugbotLowFindings,
        ciFailureRate: week.ciFailureRate,
        reworkPrs: week.reworkPrs,
        productionDeployments: week.productionDeployments,
        securityScanFailures: week.securityScanFailures,
        reviewerCommentCount: week.reviewerCommentCount,
        avgPrCycleTimeHours: week.avgPrCycleTimeHours,
        qualityScore,
        spendPerMergedPr,
        roiBucket: classification.bucket satisfies RoiBucket,
        recommendedAction: classification.recommendedAction,
        sourceRefs: allWeeklySourceRefs,
      };
    });
  },
);

function average(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((acc, v) => acc + v, 0) / values.length;
}

/** Exported list of week starts used to build axis ticks. */
export const mockWeeks = WEEKS;
