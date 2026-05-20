import { MockDataProvider } from "@/lib/data/providers/MockDataProvider";
import type { DataProvider } from "@/lib/data/providers/DataProvider";
import type {
  DashboardData,
  DeveloperWeeklyMetric,
  ExecutiveSummary,
  RecommendationCard,
  TeamWeeklyMetric,
} from "@/lib/data/types";
import {
  calculateAiCodeSurvivalRate,
  calculateEstimatedSavingsOpportunity,
  calculateMergeRate,
  calculateSpendAtRisk,
  calculateSpendPerMergedPr,
  qualityScoreDefinition,
  qualityScoreOnly,
  summarizeDeveloper,
} from "@/lib/metrics";
import { mockRecommendations } from "@/lib/data/mock/recommendations";

/**
 * Single composition entry point used by every dashboard page.
 *
 * Today: instantiates `MockDataProvider` and computes derived views in-memory.
 * Later: would compose CursorProvider + AzureDevOpsProvider + CiCdProvider +
 *        SecurityScannerProvider + ReleaseProvider, run each output through
 *        `lib/data/normalize/*`, join on the identity map, and emit the same
 *        `DashboardData` shape.
 *
 * Because every page consumes only the normalized output, switching to real
 * providers does not require any UI changes.
 */
export async function getDashboardData(
  provider: DataProvider = new MockDataProvider(),
): Promise<DashboardData> {
  const [developerWeeklyMetrics, pullRequestMetrics, dataSources, identityMap] =
    await Promise.all([
      provider.getDeveloperWeeklyMetrics(),
      provider.getPullRequestMetrics(),
      provider.getDataSources(),
      provider.getIdentityMap(),
    ]);

  const teamWeeklyMetrics = computeTeamWeeklyMetrics(developerWeeklyMetrics);
  const executiveSummary = computeExecutiveSummary(developerWeeklyMetrics);

  return {
    developerWeeklyMetrics,
    pullRequestMetrics,
    teamWeeklyMetrics,
    executiveSummary,
    dataSources,
    qualityScoreDefinition,
    recommendations: mockRecommendations satisfies RecommendationCard[],
    identityMap,
  };
}

/* -- Derived views ------------------------------------------------------ */

/** Roll developer-week rows into team-week rows. */
function computeTeamWeeklyMetrics(
  rows: DeveloperWeeklyMetric[],
): TeamWeeklyMetric[] {
  const byTeamWeek = new Map<string, DeveloperWeeklyMetric[]>();
  for (const row of rows) {
    const key = `${row.team}|${row.weekStart}`;
    const bucket = byTeamWeek.get(key);
    if (bucket) {
      bucket.push(row);
    } else {
      byTeamWeek.set(key, [row]);
    }
  }

  const teamWeekRows: TeamWeeklyMetric[] = [];
  for (const [, members] of byTeamWeek) {
    const first = members[0];
    const totalSpendUsd = sum(members, (r) => r.cursorSpendUsd);
    const spendAtRiskUsd = sum(members, (r) =>
      r.roiBucket === "Expensive churn" || r.roiBucket === "Investigate"
        ? r.cursorSpendUsd
        : 0,
    );
    const prsOpened = sum(members, (r) => r.prsOpened);
    const prsMerged = sum(members, (r) => r.prsMerged);
    const aiAssistedCommittedLines = sum(
      members,
      (r) => r.aiAssistedCommittedLines,
    );
    const aiCodeSurvivalRate = avg(members.map((r) => r.aiCodeSurvivalRate));
    const securityScanFailures = sum(members, (r) => r.securityScanFailures);
    const productionDeployments = sum(members, (r) => r.productionDeployments);

    const avgQualityScore = avg(members.map((r) => r.qualityScore));
    const mergeRate = calculateMergeRate(prsOpened, prsMerged);
    const spendPerMergedPr = calculateSpendPerMergedPr(totalSpendUsd, prsMerged);

    teamWeekRows.push({
      weekStart: first.weekStart,
      team: first.team,
      totalSpendUsd,
      spendAtRiskUsd,
      prsOpened,
      prsMerged,
      mergeRate,
      aiAssistedCommittedLines,
      aiCodeSurvivalRate,
      avgQualityScore,
      securityScanFailures,
      productionDeployments,
      spendPerMergedPr,
      recommendedAction: pickTeamRecommendation(spendAtRiskUsd, avgQualityScore, mergeRate),
    });
  }

  return teamWeekRows.sort((a, b) => a.weekStart.localeCompare(b.weekStart) || a.team.localeCompare(b.team));
}

function pickTeamRecommendation(
  spendAtRiskUsd: number,
  avgQualityScore: number,
  mergeRate: number,
): string {
  if (spendAtRiskUsd > 600 && avgQualityScore < 65) {
    return "Coach + cap premium models; require plan mode on risky repos.";
  }
  if (avgQualityScore >= 80 && mergeRate >= 0.7) {
    return "Scale workflows as a team best-practice example.";
  }
  if (avgQualityScore < 70) {
    return "Coach: smaller PRs, plan mode, automated review.";
  }
  return "Monitor and reinforce existing practices.";
}

/** Compute the executive headline cards + readout text from per-week rows. */
function computeExecutiveSummary(
  rows: DeveloperWeeklyMetric[],
): ExecutiveSummary {
  const totalSpendUsd = sum(rows, (r) => r.cursorSpendUsd);
  const spendAtRiskUsd = calculateSpendAtRisk(rows);
  const prsMergedInfluencedByAi = sum(rows, (r) =>
    r.aiAssistedCommittedLines > 0 ? r.prsMerged : 0,
  );
  const aiAssistedCommittedLines = sum(rows, (r) => r.aiAssistedCommittedLines);
  const averageQualityScore = recomputeAggregateQualityScore(rows);

  const aiLinesInMerged = sum(rows, (r) => r.aiAssistedCommittedLines * r.aiCodeSurvivalRate);
  const aiLinesInAll = aiAssistedCommittedLines;
  const aiCodeSurvivalRate = calculateAiCodeSurvivalRate(aiLinesInMerged, aiLinesInAll);

  // Per-developer roll-up used for hotspot/power-user counts.
  const developers = aggregateByDeveloper(rows);
  const powerUserCount = developers.filter((d) => d.roiBucket === "AI power user producing value").length;
  const hotspotCount = developers.filter(
    (d) => d.roiBucket === "Expensive churn" || d.roiBucket === "Investigate",
  ).length;

  const estimatedSavingsOpportunityUsd = calculateEstimatedSavingsOpportunity(rows);

  return {
    windowLabel: buildWindowLabel(rows),
    totalSpendUsd,
    spendAtRiskUsd,
    prsMergedInfluencedByAi,
    aiAssistedCommittedLines,
    averageQualityScore,
    aiCodeSurvivalRate,
    powerUserCount,
    hotspotCount,
    estimatedSavingsOpportunityUsd,
    insights: buildInsights(rows, spendAtRiskUsd, totalSpendUsd),
  };
}

function recomputeAggregateQualityScore(rows: DeveloperWeeklyMetric[]): number {
  // The displayed "average quality score" uses the same per-row formula
  // rather than re-deriving from raw inputs at aggregate scale. This keeps
  // the headline number consistent with the per-row column shown on the
  // Raw Data page.
  return avg(rows.map((r) => r.qualityScore));
}

/** Aggregate per-week rows into per-developer summaries. */
function aggregateByDeveloper(rows: DeveloperWeeklyMetric[]) {
  const byDev = new Map<string, DeveloperWeeklyMetric[]>();
  for (const row of rows) {
    const bucket = byDev.get(row.developerId);
    if (bucket) {
      bucket.push(row);
    } else {
      byDev.set(row.developerId, [row]);
    }
  }
  return Array.from(byDev.values()).map((devRows) => summarizeDeveloper(devRows));
}

function buildWindowLabel(rows: DeveloperWeeklyMetric[]): string {
  if (rows.length === 0) return "";
  const weeks = Array.from(new Set(rows.map((r) => r.weekStart))).sort();
  return `${formatLabel(weeks[0])} — ${formatLabel(weeks[weeks.length - 1])}`;
}

function formatLabel(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function buildInsights(
  rows: DeveloperWeeklyMetric[],
  spendAtRiskUsd: number,
  totalSpendUsd: number,
): string[] {
  const developers = aggregateByDeveloper(rows);
  const ranked = [...developers].sort((a, b) => b.totalSpendUsd - a.totalSpendUsd);
  const topSpenderShare =
    totalSpendUsd > 0
      ? (ranked.slice(0, 3).reduce((acc, d) => acc + d.totalSpendUsd, 0) / totalSpendUsd) * 100
      : 0;

  // Identify the team with the highest spend-at-risk to make the readout concrete.
  const teamSpendAtRisk = new Map<string, number>();
  for (const row of rows) {
    if (row.roiBucket === "Expensive churn" || row.roiBucket === "Investigate") {
      teamSpendAtRisk.set(row.team, (teamSpendAtRisk.get(row.team) ?? 0) + row.cursorSpendUsd);
    }
  }
  const highestRiskTeam = Array.from(teamSpendAtRisk.entries()).sort(
    (a, b) => b[1] - a[1],
  )[0]?.[0] ?? "Member Portal";

  // Identify the strongest team to balance the narrative.
  const teamAvgQuality = new Map<string, { sum: number; n: number; merges: number }>();
  for (const row of rows) {
    const entry = teamAvgQuality.get(row.team) ?? { sum: 0, n: 0, merges: 0 };
    entry.sum += row.qualityScore;
    entry.n += 1;
    entry.merges += row.prsMerged;
    teamAvgQuality.set(row.team, entry);
  }
  const strongestTeam = Array.from(teamAvgQuality.entries())
    .map(([team, v]) => ({ team, avg: v.sum / v.n, merges: v.merges }))
    .sort((a, b) => b.avg - a.avg || b.merges - a.merges)[0]?.team ?? "Payments";

  return [
    `High spend is concentrated in a small set of developers — the top 3 account for ${topSpenderShare.toFixed(0)}% of all Cursor spend, but only a portion of that spend is currently converting into production-quality output.`,
    `The ${highestRiskTeam} team has the highest Spend at Risk in the current window, driven by low merge rate, elevated CI failures, and repeated automated review findings.`,
    `The ${strongestTeam} team is showing strong AI ROI: high merged output, low quality findings, and consistent production deployments. Document and replicate.`,
    `Recommended action is targeted coaching and model controls — not blanket AI spend cuts. See the Recommended Actions page for specific developer-level interventions.`,
    `Roughly $${Math.round(spendAtRiskUsd).toLocaleString()} of spend is currently classified at risk; a conservative 30% recovery on the Expensive Churn bucket alone is a meaningful savings opportunity.`,
  ];
}

function sum<T>(items: T[], pick: (item: T) => number): number {
  return items.reduce((acc, item) => acc + pick(item), 0);
}

function avg(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((acc, v) => acc + v, 0) / values.length;
}

// re-export so pages can call `qualityScoreOnly` if needed without importing
// from a different module path.
export { qualityScoreOnly };
