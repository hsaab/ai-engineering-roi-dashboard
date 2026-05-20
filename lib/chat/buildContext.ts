import type { DashboardData } from "@/lib/data/types";
import { summarizeDeveloper } from "@/lib/metrics";

/**
 * Compact, deterministic JSON description of the dashboard state.
 *
 * This is the *only* data Claude is allowed to reason over — we never send
 * the user's raw question to the model without grounding it in this
 * snapshot. The shape mirrors what an executive would see on screen:
 *
 *   - `summary`        ← headline KPIs
 *   - `developers[]`   ← one row per developer (windowed totals + bucket)
 *   - `teams[]`        ← one row per team (windowed)
 *   - `pullRequests[]` ← compact PR records the user can drill into
 *   - `recommendations[]` ← the leadership decisions on the Actions page
 *   - `dataSources[]`  ← lineage table from `lib/sourceMap.ts`
 *   - `identityMap[]`  ← Cursor email ↔ Azure DevOps identity mapping
 *
 * Numbers are rounded to keep the prompt small and prevent the model from
 * spuriously reading more precision than the source provides.
 */
export interface ChatDashboardContext {
  windowLabel: string;
  generatedAt: string;
  summary: SummarySnapshot;
  developers: DeveloperSnapshot[];
  teams: TeamSnapshot[];
  pullRequests: PullRequestSnapshot[];
  recommendations: RecommendationSnapshot[];
  dataSources: DataSourceSnapshot[];
  identityMap: IdentitySnapshot[];
  metricDefinitions: Record<string, string>;
  roiBucketRules: string[];
}

interface SummarySnapshot {
  totalSpendUsd: number;
  spendAtRiskUsd: number;
  estimatedSavingsOpportunityUsd: number;
  prsMergedInfluencedByAi: number;
  aiAssistedCommittedLines: number;
  averageQualityScore: number;
  aiCodeSurvivalRatePct: number;
  powerUserCount: number;
  hotspotCount: number;
  developerCount: number;
  teamCount: number;
  insights: string[];
}

interface DeveloperSnapshot {
  developerId: string;
  developerName: string;
  developerEmail: string;
  team: string;
  totalSpendUsd: number;
  spendPerMergedPr: number;
  agentRuns: number;
  premiumModelUsagePct: number;
  avgContextUsagePct: number;
  prsOpened: number;
  prsMerged: number;
  mergeRatePct: number;
  aiAssistedCommittedLines: number;
  aiCodeSurvivalRatePct: number;
  qualityScore: number;
  ciFailureRatePct: number;
  bugbotCritical: number;
  bugbotHigh: number;
  bugbotMedium: number;
  bugbotLow: number;
  reworkPrs: number;
  productionDeployments: number;
  securityScanFailures: number;
  reviewerCommentCount: number;
  roiBucket: string;
  recommendedAction: string;
}

interface TeamSnapshot {
  team: string;
  totalSpendUsd: number;
  spendAtRiskUsd: number;
  prsOpened: number;
  prsMerged: number;
  mergeRatePct: number;
  avgQualityScore: number;
  aiAssistedCommittedLines: number;
  aiCodeSurvivalRatePct: number;
  productionDeployments: number;
  securityScanFailures: number;
  spendPerMergedPrUsd: number;
  developerCount: number;
}

interface PullRequestSnapshot {
  prId: string;
  title: string;
  developer: string;
  team: string;
  repo: string;
  status: string;
  ciStatus: string;
  securityScanStatus: string;
  deploymentStatus: string;
  aiAssistedLines: number;
  totalChangedLines: number;
  aiSharePct: number;
  bugbotCritical: number;
  bugbotHigh: number;
  bugbotMedium: number;
  bugbotLow: number;
  reviewerComments: number;
  reworkRequired: boolean;
  qualityScore: number;
}

interface RecommendationSnapshot {
  group: string;
  target: string;
  team: string;
  reason: string;
  recommendedAction: string;
  expectedOutcome: string;
  supportingMetrics: string[];
  sourceSignals: string[];
}

interface DataSourceSnapshot {
  metric: string;
  prototypeField: string;
  currentDemoSource: string;
  realWorldSource: string;
  collectionMethod: string;
  joinKeys: string[];
  caveats: string;
  ownerSystem: string;
  apiEndpoints?: Array<{
    label: string;
    docsUrl: string;
    method: string;
    path: string;
    responseFields: string[];
    availability?: string;
    derived?: boolean;
  }>;
}

interface IdentitySnapshot {
  displayName: string;
  team: string;
  cursorUserEmail: string;
  azureDevOpsUserEmail: string;
  azureDevOpsDescriptor: string;
  gitAuthorEmail: string;
}

/**
 * Convert the dashboard payload into the compact context object Claude reads.
 */
export function buildChatContext(data: DashboardData): ChatDashboardContext {
  const developers = aggregateDevelopers(data);
  const teams = aggregateTeams(developers);

  const summary: SummarySnapshot = {
    totalSpendUsd: round0(data.executiveSummary.totalSpendUsd),
    spendAtRiskUsd: round0(data.executiveSummary.spendAtRiskUsd),
    estimatedSavingsOpportunityUsd: round0(
      data.executiveSummary.estimatedSavingsOpportunityUsd,
    ),
    prsMergedInfluencedByAi: data.executiveSummary.prsMergedInfluencedByAi,
    aiAssistedCommittedLines: data.executiveSummary.aiAssistedCommittedLines,
    averageQualityScore: round0(data.executiveSummary.averageQualityScore),
    aiCodeSurvivalRatePct: round1(data.executiveSummary.aiCodeSurvivalRate * 100),
    powerUserCount: data.executiveSummary.powerUserCount,
    hotspotCount: data.executiveSummary.hotspotCount,
    developerCount: developers.length,
    teamCount: teams.length,
    insights: data.executiveSummary.insights,
  };

  const pullRequests: PullRequestSnapshot[] = data.pullRequestMetrics.map((pr) => ({
    prId: pr.prId,
    title: pr.title,
    developer: pr.developerName,
    team: pr.team,
    repo: pr.repo,
    status: pr.status,
    ciStatus: pr.ciStatus,
    securityScanStatus: pr.securityScanStatus,
    deploymentStatus: pr.deploymentStatus,
    aiAssistedLines: pr.aiAssistedLines,
    totalChangedLines: pr.totalChangedLines,
    aiSharePct: round1(pr.aiSharePct * 100),
    bugbotCritical: pr.bugbotCriticalFindings,
    bugbotHigh: pr.bugbotHighFindings,
    bugbotMedium: pr.bugbotMediumFindings,
    bugbotLow: pr.bugbotLowFindings,
    reviewerComments: pr.reviewerComments,
    reworkRequired: pr.reworkRequired,
    qualityScore: pr.qualityScore,
  }));

  const recommendations: RecommendationSnapshot[] = data.recommendations.map(
    (r) => ({
      group: r.group,
      target: r.target,
      team: r.team,
      reason: r.reason,
      recommendedAction: r.recommendedAction,
      expectedOutcome: r.expectedOutcome,
      supportingMetrics: r.supportingMetrics,
      sourceSignals: r.sourceSignals,
    }),
  );

  const dataSources: DataSourceSnapshot[] = data.dataSources.map((source) => ({
    metric: source.metric,
    prototypeField: source.prototypeField,
    currentDemoSource: source.currentDemoSource,
    realWorldSource: source.realWorldSource,
    collectionMethod: source.collectionMethod,
    joinKeys: source.joinKeys,
    caveats: source.caveats,
    ownerSystem: source.ownerSystem,
    apiEndpoints: source.apiEndpoints?.map((e) => ({
      label: e.label,
      docsUrl: e.docsUrl,
      method: e.method,
      path: e.path,
      responseFields: e.responseFields,
      availability: e.availability,
      derived: e.derived,
    })),
  }));

  const identityMap: IdentitySnapshot[] = data.identityMap.map((id) => ({
    displayName: id.displayName,
    team: id.team,
    cursorUserEmail: id.cursorUserEmail,
    azureDevOpsUserEmail: id.azureDevOpsUserEmail,
    azureDevOpsDescriptor: id.azureDevOpsDescriptor,
    gitAuthorEmail: id.gitAuthorEmail,
  }));

  return {
    windowLabel: data.executiveSummary.windowLabel,
    generatedAt: new Date().toISOString(),
    summary,
    developers,
    teams,
    pullRequests,
    recommendations,
    dataSources,
    identityMap,
    metricDefinitions: METRIC_DEFINITIONS,
    roiBucketRules: ROI_BUCKET_RULES,
  };
}

/* -- helpers ----------------------------------------------------------- */

function aggregateDevelopers(data: DashboardData): DeveloperSnapshot[] {
  const byDev = new Map<string, typeof data.developerWeeklyMetrics>();
  for (const row of data.developerWeeklyMetrics) {
    const list = byDev.get(row.developerId);
    if (list) list.push(row);
    else byDev.set(row.developerId, [row]);
  }
  return Array.from(byDev.values()).map((rows) => {
    const summary = summarizeDeveloper(rows);
    return {
      developerId: summary.developerId,
      developerName: summary.developerName,
      developerEmail: summary.developerEmail,
      team: summary.team,
      totalSpendUsd: round0(summary.totalSpendUsd),
      spendPerMergedPr: round2(summary.spendPerMergedPr),
      agentRuns: summary.agentRuns,
      premiumModelUsagePct: round1(summary.premiumModelUsagePct * 100),
      avgContextUsagePct: round1(summary.avgContextUsagePct * 100),
      prsOpened: summary.prsOpened,
      prsMerged: summary.prsMerged,
      mergeRatePct: round1(summary.mergeRate * 100),
      aiAssistedCommittedLines: summary.aiAssistedCommittedLines,
      aiCodeSurvivalRatePct: round1(summary.aiCodeSurvivalRate * 100),
      qualityScore: Math.round(summary.qualityScore),
      ciFailureRatePct: round1(summary.ciFailureRate * 100),
      bugbotCritical: summary.bugbotCriticalFindings,
      bugbotHigh: summary.bugbotHighFindings,
      bugbotMedium: summary.bugbotMediumFindings,
      bugbotLow: summary.bugbotLowFindings,
      reworkPrs: summary.reworkPrs,
      productionDeployments: summary.productionDeployments,
      securityScanFailures: summary.securityScanFailures,
      reviewerCommentCount: summary.reviewerCommentCount,
      roiBucket: summary.roiBucket,
      recommendedAction: summary.recommendedAction,
    };
  });
}

function aggregateTeams(developers: DeveloperSnapshot[]): TeamSnapshot[] {
  const byTeam = new Map<string, DeveloperSnapshot[]>();
  for (const dev of developers) {
    const list = byTeam.get(dev.team);
    if (list) list.push(dev);
    else byTeam.set(dev.team, [dev]);
  }
  return Array.from(byTeam.entries()).map(([team, devs]) => {
    const totalSpend = sum(devs.map((d) => d.totalSpendUsd));
    const spendAtRisk = sum(
      devs
        .filter((d) => d.roiBucket === "Expensive churn" || d.roiBucket === "Investigate")
        .map((d) => d.totalSpendUsd),
    );
    const prsOpened = sum(devs.map((d) => d.prsOpened));
    const prsMerged = sum(devs.map((d) => d.prsMerged));
    const aiAssistedCommittedLines = sum(devs.map((d) => d.aiAssistedCommittedLines));
    const productionDeployments = sum(devs.map((d) => d.productionDeployments));
    const securityScanFailures = sum(devs.map((d) => d.securityScanFailures));
    const avgQuality =
      devs.reduce((acc, d) => acc + d.qualityScore, 0) / Math.max(devs.length, 1);
    const avgSurvival =
      devs.reduce((acc, d) => acc + d.aiCodeSurvivalRatePct, 0) /
      Math.max(devs.length, 1);
    return {
      team,
      totalSpendUsd: totalSpend,
      spendAtRiskUsd: spendAtRisk,
      prsOpened,
      prsMerged,
      mergeRatePct: round1(prsOpened > 0 ? (prsMerged / prsOpened) * 100 : 0),
      avgQualityScore: Math.round(avgQuality),
      aiAssistedCommittedLines,
      aiCodeSurvivalRatePct: round1(avgSurvival),
      productionDeployments,
      securityScanFailures,
      spendPerMergedPrUsd: prsMerged > 0 ? round2(totalSpend / prsMerged) : totalSpend,
      developerCount: devs.length,
    };
  });
}

function sum(values: number[]): number {
  return values.reduce((acc, v) => acc + v, 0);
}

function round0(value: number): number {
  return Math.round(value);
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

const METRIC_DEFINITIONS: Record<string, string> = {
  "Quality Score":
    "0–100 configurable signal. base=100; minus per-severity Bugbot findings (20/10/3/1), minus 25×ciFailureRate, minus 5×reworkPrs, minus 8×securityScanFailures, minus min(10, reviewerCommentCount/4); plus min(9, 3×productionDeployments), plus 5 if mergeRate>0.75; clamped to [0,100]. Treat as a comparable signal, not absolute truth.",
  "Merge Rate": "PRs merged / PRs opened in the window.",
  "Spend per Merged PR": "Cursor spend / PRs merged. Lower is better.",
  "AI Code Survival Rate":
    "AI-assisted lines in merged PRs / AI-assisted lines across all PRs.",
  "Spend at Risk":
    "Sum of Cursor spend across developers in the Expensive Churn or Investigate buckets.",
  "Estimated Savings Opportunity":
    "0.30 × Cursor spend in the Expensive Churn bucket (deliberately conservative).",
  "Context Usage":
    "Average share of context window used per developer per week (Cursor signal).",
  "Premium Model Usage":
    "Share of tokens / requests using premium models (Cursor Analytics).",
};

const ROI_BUCKET_RULES: string[] = [
  "Order of evaluation matters — the first matching rule wins.",
  "Expensive churn: spend ≥ $1,500 AND (avg qualityScore < 50 OR prsMerged < 13) AND (avg ciFailureRate > 0.30 OR high+critical Bugbot ≥ 50). Action: temporary premium model cap, plan mode, automated review.",
  "Investigate: avg context ≥ 0.65 with prsMerged < 20, OR aiAssistedLines ≥ 6000 with avg survival < 0.45, OR ≥ 8 security scan failures. Action: review workflow, repo scope, rules, scanner feedback.",
  "AI power user producing value: spend ≥ $1,500 AND prsMerged ≥ 20 AND avg quality ≥ 75 AND productionDeployments ≥ 5. Action: keep enabled, scale workflow.",
  "Efficient productive user: spend < $1,500 AND avg quality ≥ 75 AND prsMerged ≥ 15. Action: share best practices.",
  "Low adoption / monitor: spend < $800 AND agentRuns < 300 AND prsMerged < 13. Action: onboarding + enablement.",
  "Coach: everything else. Meaningful usage with inconsistent or improving quality. Action: smaller PRs, plan mode, review checklist.",
];
