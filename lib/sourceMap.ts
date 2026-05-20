import type { DataSourceDefinition } from "@/lib/data/types";

/**
 * Metric-to-source mapping
 * -----------------------------------------------------------------------
 * Single source of truth for *where every displayed metric ultimately
 * comes from*. The Data Sources page renders this table verbatim so
 * executives can audit the lineage of every number on the dashboard.
 *
 * Each row that is owned by Cursor links to the *exact* public Admin /
 * Analytics / AI Code Tracking API endpoint that returns the underlying
 * data, plus the specific response field(s) to read. This is the result
 * of a 1:1 verification pass against
 * https://cursor.com/docs/api on 2026-05-20.
 *
 * Notes that came out of that audit (read before believing the numbers):
 *   - Average Context Usage % is **not** directly exposed by any public
 *     Cursor API. The closest signal is per-event `inputTokens` from
 *     /teams/filtered-usage-events, which would need to be ratio'd
 *     against a known model context window to approximate it. Treated
 *     as derived in this prototype.
 *   - Premium Model Usage % is also derived, not direct: the Analytics
 *     API returns per-model message counts (/analytics/team/models),
 *     and "premium share" must be computed by classifying which models
 *     count as premium for the customer's plan.
 *   - The Bugbot Analytics endpoint exposes severity buckets `high`,
 *     `medium`, `low` — there is no `critical` tier in the public API.
 *     This prototype's `bugbotCriticalFindings` field would in practice
 *     either be merged into `high` or sourced from a separate code-quality
 *     scanner (Sonar / Snyk Code) for organizations that track a
 *     separate critical tier.
 *   - The AI Code Tracking API is Enterprise + Alpha. Response shapes
 *     may change. Customers must contact sales to enable it.
 */
export const sourceMap: DataSourceDefinition[] = [
  {
    metric: "Cursor Spend",
    prototypeField: "developerWeeklyMetric.cursorSpendUsd",
    currentDemoSource: "MockDataProvider",
    realWorldSource: "Cursor Admin API",
    collectionMethod:
      "Pull current billing cycle from /teams/spend (per-user `spendCents`). For granular per-day or per-week aggregation, sum `chargedCents` from /teams/filtered-usage-events.",
    joinKeys: ["developer email", "billing cycle", "time window"],
    caveats:
      "/teams/spend is scoped to the current billing cycle. Historical per-week roll-ups require summing /teams/filtered-usage-events. Both endpoints are Enterprise-only.",
    ownerSystem: "Cursor",
    apiEndpoints: [
      {
        label: "Admin API · Get Spending Data",
        docsUrl:
          "https://cursor.com/docs/account/teams/admin-api#get-spending-data",
        method: "POST",
        path: "/teams/spend",
        responseFields: [
          "teamMemberSpend[].spendCents",
          "teamMemberSpend[].overallSpendCents",
          "teamMemberSpend[].fastPremiumRequests",
        ],
        availability: "Enterprise only",
      },
      {
        label: "Admin API · Get Usage Events",
        docsUrl:
          "https://cursor.com/docs/account/teams/admin-api#get-usage-events-data",
        method: "POST",
        path: "/teams/filtered-usage-events",
        responseFields: [
          "usageEvents[].chargedCents",
          "usageEvents[].timestamp",
          "usageEvents[].userEmail",
        ],
        availability: "Enterprise only",
      },
    ],
  },
  {
    metric: "Usage Events",
    prototypeField: "developerWeeklyMetric.agentRuns",
    currentDemoSource: "MockDataProvider",
    realWorldSource: "Cursor Admin API",
    collectionMethod:
      "Pull per-user-per-day events from /teams/daily-usage-data and sum `agentRequests` + `composerRequests` (+ optionally `chatRequests`, `cmdkUsages`) over the displayed window.",
    joinKeys: ["developer email", "time window"],
    caveats:
      "Data is aggregated hourly server-side; the docs recommend polling at most once per hour. Date range per call cannot exceed 30 days.",
    ownerSystem: "Cursor",
    apiEndpoints: [
      {
        label: "Admin API · Get Daily Usage Data",
        docsUrl:
          "https://cursor.com/docs/account/teams/admin-api#get-daily-usage-data",
        method: "POST",
        path: "/teams/daily-usage-data",
        responseFields: [
          "data[].agentRequests",
          "data[].composerRequests",
          "data[].chatRequests",
          "data[].cmdkUsages",
        ],
        availability: "Enterprise only",
      },
    ],
  },
  {
    metric: "Premium Model Usage %",
    prototypeField: "developerWeeklyMetric.premiumModelUsagePct",
    currentDemoSource: "MockDataProvider",
    realWorldSource: "Cursor Analytics API (derived)",
    collectionMethod:
      "Derived. /analytics/by-user/models returns per-user per-model `messages` counts. Classify each model as premium / non-premium per the customer's plan, then compute premium share = (sum of premium messages) / (sum of all messages).",
    joinKeys: ["developer email", "time window"],
    caveats:
      "No direct 'premium share' field in the public API. The set of models considered premium changes over time and is plan-dependent — the classifier must be maintained alongside Cursor pricing changes.",
    ownerSystem: "Cursor",
    apiEndpoints: [
      {
        label: "Analytics API · Model Usage By User",
        docsUrl:
          "https://cursor.com/docs/account/teams/analytics-api#model-usage-by-user",
        method: "GET",
        path: "/analytics/by-user/models",
        responseFields: [
          "data[email].model_breakdown.{modelName}.messages",
          "data[email].model_breakdown.{modelName}.users",
        ],
        availability: "Enterprise only",
        derived: true,
      },
      {
        label: "Analytics API · Team Model Usage",
        docsUrl:
          "https://cursor.com/docs/account/teams/analytics-api#model-usage",
        method: "GET",
        path: "/analytics/team/models",
        responseFields: [
          "data[].model_breakdown.{modelName}.messages",
          "data[].model_breakdown.{modelName}.users",
        ],
        availability: "Enterprise only",
        derived: true,
      },
    ],
  },
  {
    metric: "Agent Edits",
    prototypeField: "developerWeeklyMetric.agentRuns",
    currentDemoSource: "MockDataProvider",
    realWorldSource: "Cursor Analytics API",
    collectionMethod:
      "Pull per-day agent edit metrics from /analytics/team/agent-edits — totals for suggested, accepted, and rejected diffs, plus lines suggested / accepted. Use /analytics/by-user/agent-edits for the same fields broken down by developer.",
    joinKeys: ["developer email", "time window"],
    caveats:
      "'Agent edits' counts accepted Composer diffs, not raw API calls. Diff and line counts are separate signals — line acceptance can stay high while diff acceptance drops if the developer is accepting larger diffs.",
    ownerSystem: "Cursor",
    apiEndpoints: [
      {
        label: "Analytics API · Team Agent Edits",
        docsUrl:
          "https://cursor.com/docs/account/teams/analytics-api#agent-edits",
        method: "GET",
        path: "/analytics/team/agent-edits",
        responseFields: [
          "data[].total_suggested_diffs",
          "data[].total_accepted_diffs",
          "data[].total_lines_accepted",
          "data[].total_lines_suggested",
        ],
        availability: "Enterprise only",
      },
      {
        label: "Analytics API · Agent Edits By User",
        docsUrl:
          "https://cursor.com/docs/account/teams/analytics-api#agent-edits-by-user",
        method: "GET",
        path: "/analytics/by-user/agent-edits",
        responseFields: [
          "data[email][].total_accepted_diffs",
          "data[email][].total_lines_accepted",
        ],
        availability: "Enterprise only",
      },
    ],
  },
  {
    metric: "Average Context Usage %",
    prototypeField: "developerWeeklyMetric.avgContextUsagePct",
    currentDemoSource: "MockDataProvider",
    realWorldSource: "Not directly exposed (would be derived)",
    collectionMethod:
      "There is no public Cursor API field for 'context window utilization %' as of 2026-05-20. The closest proxy is per-event `tokenUsage.inputTokens` from /teams/filtered-usage-events, which would need to be ratio'd against a known model context window to approximate utilization.",
    joinKeys: ["developer email", "session id", "time window"],
    caveats:
      "Cannot be sourced from the public API without a per-model context-window lookup table and event-level token data. Treat as a placeholder in this prototype — flagging it as a known integration gap.",
    ownerSystem: "Cursor",
    apiEndpoints: [
      {
        label: "Admin API · Get Usage Events (closest proxy)",
        docsUrl:
          "https://cursor.com/docs/account/teams/admin-api#get-usage-events-data",
        method: "POST",
        path: "/teams/filtered-usage-events",
        responseFields: [
          "usageEvents[].tokenUsage.inputTokens",
          "usageEvents[].tokenUsage.cacheReadTokens",
          "usageEvents[].model",
        ],
        availability: "Enterprise only",
        derived: true,
      },
    ],
  },
  {
    metric: "AI-Assisted Committed Lines",
    prototypeField: "developerWeeklyMetric.aiAssistedCommittedLines",
    currentDemoSource: "MockDataProvider",
    realWorldSource: "Cursor AI Code Tracking API",
    collectionMethod:
      "Pull per-commit metrics from /analytics/ai-code/commits and sum (`tabLinesAdded` + `composerLinesAdded`) per developer per week. Join to Azure DevOps PRs via `commitHash` to attribute the AI lines to merged code.",
    joinKeys: ["commit SHA", "repo", "author email", "time window"],
    caveats:
      "AI Code Tracking API is Enterprise + Alpha — response shapes may change. Workspace limitation: metrics are only calculated for the git repo at the workspace root (multi-root not supported). Requires customer to have access enabled.",
    ownerSystem: "Cursor",
    apiEndpoints: [
      {
        label: "AI Code Tracking API · Get AI Commit Metrics",
        docsUrl:
          "https://cursor.com/docs/account/teams/ai-code-tracking-api#get-ai-commit-metrics-json-paginated",
        method: "GET",
        path: "/analytics/ai-code/commits",
        responseFields: [
          "items[].commitHash",
          "items[].tabLinesAdded",
          "items[].composerLinesAdded",
          "items[].nonAiLinesAdded",
          "items[].userEmail",
        ],
        availability: "Enterprise only · Alpha",
      },
      {
        label: "AI Code Tracking API · Get AI Code Change Metrics",
        docsUrl:
          "https://cursor.com/docs/account/teams/ai-code-tracking-api#get-ai-code-change-metrics-json-paginated",
        method: "GET",
        path: "/analytics/ai-code/changes",
        responseFields: [
          "items[].changeId",
          "items[].source",
          "items[].totalLinesAdded",
          "items[].userEmail",
        ],
        availability: "Enterprise only · Alpha",
      },
    ],
  },
  {
    metric: "Bugbot / Automated Review Findings",
    prototypeField: "pullRequestMetric.bugbot*Findings",
    currentDemoSource: "MockDataProvider",
    realWorldSource: "Cursor Analytics API · Bugbot",
    collectionMethod:
      "Pull per-PR Bugbot review analytics from /analytics/team/bugbot. Read `issues.by_severity.{high,medium,low}` and `issues_resolved.by_severity.{high,medium,low}`.",
    joinKeys: ["PR url", "repo", "PR number", "time window"],
    caveats:
      "Cursor's Bugbot Analytics API exposes severity buckets `high`, `medium`, and `low` — there is no `critical` tier in the public response. The prototype's `bugbotCriticalFindings` field would either be merged into the `high` count or be sourced from a separate code-quality scanner (Sonar / Snyk / etc.). Requires Bugbot to be enabled on the team.",
    ownerSystem: "Cursor",
    apiEndpoints: [
      {
        label: "Analytics API · Bugbot Analytics",
        docsUrl:
          "https://cursor.com/docs/account/teams/analytics-api#bugbot-analytics",
        method: "GET",
        path: "/analytics/team/bugbot",
        responseFields: [
          "data[].repo",
          "data[].pr_number",
          "data[].issues.total",
          "data[].issues.by_severity.high",
          "data[].issues.by_severity.medium",
          "data[].issues.by_severity.low",
          "data[].issues_resolved.by_severity.high",
        ],
        availability: "Enterprise only · Bugbot must be enabled",
      },
    ],
  },
  {
    metric: "PR Status",
    prototypeField: "pullRequestMetric.status",
    currentDemoSource: "MockDataProvider",
    realWorldSource: "Azure DevOps Repos REST APIs or customer DevOps export",
    collectionMethod: "Pull PR records by repo/project/date.",
    joinKeys: ["PR id", "repo", "author email", "commit SHA"],
    caveats:
      "Requires customer Azure DevOps permissions and project configuration.",
    ownerSystem: "Azure DevOps",
  },
  {
    metric: "PR Author / Reviewers / Comments",
    prototypeField: "pullRequestMetric.reviewerComments",
    currentDemoSource: "MockDataProvider",
    realWorldSource: "Azure DevOps Repos REST APIs or customer DevOps export",
    collectionMethod: "Pull PR metadata, reviewers, and threads/comments.",
    joinKeys: ["PR id", "repo", "Azure DevOps identity"],
    caveats: "Reviewer/comment APIs may require additional permissions.",
    ownerSystem: "Azure DevOps",
  },
  {
    metric: "Commit SHA / Branch / Repo",
    prototypeField: "pullRequestMetric.commitShas",
    currentDemoSource: "MockDataProvider",
    realWorldSource: "Azure DevOps Repos",
    collectionMethod: "Pull commit and PR metadata.",
    joinKeys: ["commit SHA", "repo", "branch", "PR id"],
    caveats:
      "Commit author identity may differ from Cursor user identity — identity mapping required.",
    ownerSystem: "Azure DevOps",
  },
  {
    metric: "Work Item / Ticket Linkage",
    prototypeField: "(not displayed today)",
    currentDemoSource: "MockDataProvider",
    realWorldSource: "Azure Boards or Jira",
    collectionMethod:
      "Pull work item links, branch naming conventions, PR links, or commit associations.",
    joinKeys: ["work item id", "PR id", "branch", "commit SHA"],
    caveats:
      "Linkage quality depends on team process and branch/commit hygiene.",
    ownerSystem: "Azure Boards / Jira",
  },
  {
    metric: "CI Status",
    prototypeField: "pullRequestMetric.ciStatus",
    currentDemoSource: "MockDataProvider",
    realWorldSource: "Azure Pipelines or customer CI/CD",
    collectionMethod: "Pull pipeline/build results per commit.",
    joinKeys: ["build id", "commit SHA", "PR id", "repo"],
    caveats: "CI system may vary by team.",
    ownerSystem: "Azure Pipelines / CI",
  },
  {
    metric: "Security Scan Status",
    prototypeField: "pullRequestMetric.securityScanStatus",
    currentDemoSource: "MockDataProvider",
    realWorldSource:
      "JFrog, Snyk, SonarQube, Checkmarx, Veracode, or customer scanner",
    collectionMethod:
      "Pull scan findings by build, commit, artifact, or PR.",
    joinKeys: ["commit SHA", "repo", "build id", "artifact id"],
    caveats: "Scanner varies by repo and policy.",
    ownerSystem: "Security scanner",
  },
  {
    metric: "Deployment Status",
    prototypeField: "pullRequestMetric.deploymentStatus",
    currentDemoSource: "MockDataProvider",
    realWorldSource:
      "Azure Pipelines Releases, Harness, Spinnaker, ServiceNow, or internal release system",
    collectionMethod: "Pull release/deployment records and join via service.",
    joinKeys: ["release id", "commit SHA", "PR id", "service name", "timestamp"],
    caveats:
      "Production attribution may require service/repo mapping.",
    ownerSystem: "Release tooling",
  },
  {
    metric: "Production Incidents / Rollbacks",
    prototypeField: "(future)",
    currentDemoSource: "MockDataProvider",
    realWorldSource:
      "ServiceNow, PagerDuty, Datadog, or internal incident management",
    collectionMethod:
      "Join incidents by service/repo/release/time window.",
    joinKeys: [
      "service name",
      "release id",
      "deployment timestamp",
      "incident timestamp",
    ],
    caveats:
      "Attribution may be probabilistic and should be treated carefully.",
    ownerSystem: "Incident management",
  },
];

/**
 * Convenience: look up source ownership grouped by system owner. Used by
 * the Data Sources page to show "what comes from Cursor vs SDLC" callouts.
 */
export function sourceMapByOwner(): Record<string, DataSourceDefinition[]> {
  return sourceMap.reduce<Record<string, DataSourceDefinition[]>>((acc, def) => {
    if (!acc[def.ownerSystem]) acc[def.ownerSystem] = [];
    acc[def.ownerSystem].push(def);
    return acc;
  }, {});
}
