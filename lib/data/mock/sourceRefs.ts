import type { SourceRef } from "@/lib/data/types";

/**
 * Reusable lineage refs for the mock dataset. Every per-week row points
 * at this list rather than duplicating the strings, so the lineage table
 * in the UI is consistent across the dataset.
 *
 * Cursor-owned refs name the exact public API endpoint + response field
 * that would populate the value in production. See `lib/sourceMap.ts`
 * for the full audit notes (verified against Cursor docs on 2026-05-20).
 */
export const cursorSpendSource: SourceRef = {
  metricName: "cursorSpendUsd",
  sourceSystem: "Cursor Admin API",
  sourceField: "teamMemberSpend[].spendCents (POST /teams/spend)",
  collectionMethod: "API pull per billing cycle; sum chargedCents from /teams/filtered-usage-events for granular per-week",
  joinKey: "developer email + billing cycle",
  notes: "Enterprise only. /teams/spend returns the current billing cycle; for historical roll-ups sum /teams/filtered-usage-events.",
  apiDocsUrl:
    "https://cursor.com/docs/account/teams/admin-api#get-spending-data",
};

export const cursorAgentRunsSource: SourceRef = {
  metricName: "agentRuns",
  sourceSystem: "Cursor Admin API",
  sourceField: "data[].agentRequests + composerRequests (POST /teams/daily-usage-data)",
  collectionMethod: "API pull per-user-per-day, aggregated to per-week",
  joinKey: "developer email + time window",
  notes: "Enterprise only. Data is aggregated hourly; date range per call cannot exceed 30 days.",
  apiDocsUrl:
    "https://cursor.com/docs/account/teams/admin-api#get-daily-usage-data",
};

export const cursorModelUsageSource: SourceRef = {
  metricName: "premiumModelUsagePct",
  sourceSystem: "Cursor Analytics API (derived)",
  sourceField:
    "data[email].model_breakdown.{modelName}.messages (GET /analytics/by-user/models)",
  collectionMethod:
    "Classify each model as premium / non-premium, then premium share = (sum of premium messages) / (sum of all messages)",
  joinKey: "developer email + time window",
  notes:
    "No direct 'premium share' field in the public API. The premium model classifier must be maintained alongside Cursor pricing updates.",
  apiDocsUrl:
    "https://cursor.com/docs/account/teams/analytics-api#model-usage-by-user",
};

export const cursorContextUsageSource: SourceRef = {
  metricName: "avgContextUsagePct",
  sourceSystem: "Not directly exposed (would be derived)",
  sourceField:
    "usageEvents[].tokenUsage.inputTokens (POST /teams/filtered-usage-events)",
  collectionMethod:
    "Public API has no context-window utilization field; closest proxy is per-event inputTokens ratio'd against the model's known context window",
  joinKey: "developer email + event timestamp",
  notes:
    "Documented integration gap. Treat as a placeholder in this prototype until Cursor exposes a context-utilization signal.",
  apiDocsUrl:
    "https://cursor.com/docs/account/teams/admin-api#get-usage-events-data",
};

export const cursorAiCodeSource: SourceRef = {
  metricName: "aiAssistedCommittedLines",
  sourceSystem: "Cursor AI Code Tracking API",
  sourceField:
    "items[].tabLinesAdded + composerLinesAdded (GET /analytics/ai-code/commits)",
  collectionMethod:
    "Pull per-commit metrics, sum AI lines per developer per week, join to PR via commitHash",
  joinKey: "commit SHA + repo + author email",
  notes:
    "Enterprise + Alpha. Workspace limitation: only the git repo at the workspace root is tracked (no multi-root). Response shapes may change.",
  apiDocsUrl:
    "https://cursor.com/docs/account/teams/ai-code-tracking-api#get-ai-commit-metrics-json-paginated",
};

export const bugbotFindingsSource: SourceRef = {
  metricName: "bugbotFindings",
  sourceSystem: "Cursor Analytics API · Bugbot",
  sourceField:
    "data[].issues.by_severity.{high,medium,low} (GET /analytics/team/bugbot)",
  collectionMethod: "Per-PR review analytics from Bugbot Analytics endpoint",
  joinKey: "repo + PR number",
  notes:
    "Public API exposes high/medium/low only — no critical tier. Requires Bugbot to be enabled on the team.",
  apiDocsUrl:
    "https://cursor.com/docs/account/teams/analytics-api#bugbot-analytics",
};

export const azDoPrSource: SourceRef = {
  metricName: "prMetrics",
  sourceSystem: "Azure DevOps Repos",
  sourceField: "pullRequest.status / merged_at",
  collectionMethod: "REST API pull by project + repo",
  joinKey: "PR id + repo + Azure DevOps identity",
  notes: "Requires customer Azure DevOps project access.",
};

export const ciSource: SourceRef = {
  metricName: "ciFailureRate",
  sourceSystem: "Azure Pipelines / customer CI",
  sourceField: "build_result + duration",
  collectionMethod: "Pipeline run pull per commit",
  joinKey: "build id + commit SHA + PR id",
  notes: "CI system may vary by team.",
};

export const securitySource: SourceRef = {
  metricName: "securityScanFailures",
  sourceSystem: "Customer security scanner",
  sourceField: "scan_finding_severity",
  collectionMethod: "Scanner pull by build/artifact",
  joinKey: "commit SHA + build id + artifact id",
  notes: "JFrog, Snyk, SonarQube, Checkmarx, or Veracode.",
};

export const releaseSource: SourceRef = {
  metricName: "productionDeployments",
  sourceSystem: "Release tooling",
  sourceField: "deployment.status + environment",
  collectionMethod: "Release/deployment record pull",
  joinKey: "release id + commit SHA + service name",
  notes:
    "Production attribution may require service/repo mapping (e.g. via ServiceNow CMDB).",
};

/** The full list of refs attached to every per-week mock row. */
export const allWeeklySourceRefs: SourceRef[] = [
  cursorSpendSource,
  cursorAgentRunsSource,
  cursorModelUsageSource,
  cursorContextUsageSource,
  cursorAiCodeSource,
  bugbotFindingsSource,
  azDoPrSource,
  ciSource,
  securitySource,
  releaseSource,
];

/** The list of refs attached to every PR-level mock row. */
export const allPrSourceRefs: SourceRef[] = [
  azDoPrSource,
  cursorAiCodeSource,
  bugbotFindingsSource,
  ciSource,
  securitySource,
  releaseSource,
];
