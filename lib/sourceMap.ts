import type { DataSourceDefinition } from "@/lib/data/types";

/**
 * Metric-to-source mapping
 * -----------------------------------------------------------------------
 * Single source of truth for *where every displayed metric ultimately
 * comes from*. The Data Sources page renders this table verbatim so
 * executives can audit the lineage of every number on the dashboard.
 *
 * Every row links to the exact public API endpoint that returns the
 * underlying data and lists the specific response field(s) to read.
 *
 * Verified against:
 *   - https://cursor.com/docs/api (Cursor Admin / Analytics / AI Code
 *     Tracking APIs) on 2026-05-20.
 *   - https://learn.microsoft.com/en-us/rest/api/azure/devops (Azure
 *     DevOps Services REST API 7.2) on 2026-05-20.
 *
 * Important notes that came out of that audit:
 *   - `avgContextUsagePct` was removed from this prototype: no public
 *     Cursor API exposes context-window utilization as a percent.
 *   - Premium Model Usage % is derived, not direct. Compute by classifying
 *     models returned by /analytics/by-user/models.
 *   - Cursor's Bugbot Analytics API exposes severity buckets `high`,
 *     `medium`, `low` — there is no `critical` tier in the public API.
 *   - The AI Code Tracking API is Enterprise + Alpha. Response shapes may
 *     change. Customers must contact sales to enable it.
 *   - Azure DevOps REST endpoints below use the v7.2 base path
 *     `https://dev.azure.com/{organization}/{project}/_apis/...`. Older
 *     deployments may still resolve `dev.azure.com` to `vssps.dev.azure.com`
 *     for identity APIs.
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
    metric: "AI-Assisted Committed Lines",
    prototypeField: "developerWeeklyMetric.aiAssistedCommittedLines",
    currentDemoSource: "MockDataProvider",
    realWorldSource: "Cursor AI Code Tracking API",
    collectionMethod:
      "Pull per-commit metrics from /analytics/ai-code/commits and sum (`tabLinesAdded` + `composerLinesAdded`) per developer per week. Join to Azure DevOps PRs via `commitHash` to attribute the AI lines to merged code.",
    joinKeys: ["commit SHA", "repo", "author email", "time window"],
    caveats:
      "AI Code Tracking API is Enterprise + Alpha — response shapes may change. Workspace limitation: metrics are only calculated for the git repo at the workspace root (multi-root not supported).",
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
      "Cursor's Bugbot Analytics API exposes severity buckets `high`, `medium`, and `low` — there is no `critical` tier in the public response. Requires Bugbot to be enabled on the team.",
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
    metric: "Cursor Security Agents (Findings)",
    prototypeField: "(future — feeds pullRequestMetric.securityScanStatus)",
    currentDemoSource: "MockDataProvider",
    realWorldSource: "Cursor Security Agents (Beta) via Cloud Agents API",
    collectionMethod:
      "Cursor Security Agents include two types: Security Reviewer (PR-triggered) and Vulnerability Scanner (cron-triggered). Findings are surfaced in the Security Agents Dashboard and can be routed to a Slack channel, issue tracker, or any MCP-connected destination. Programmatic access today is via the Cloud Agents API: list agents, list runs, fetch run state, stream output, or list run artifacts. There is no dedicated `/analytics/team/security-agents` endpoint as of 2026-05-20 — findings JSON must be either parsed from run output/artifacts or read from the destination the agent was configured to push to.",
    joinKeys: ["agent id", "run id", "repo", "PR url", "commit SHA"],
    caveats:
      "Beta · Teams + Enterprise only. The dashboard surfaces three roll-up metrics (vulnerabilities found, issues fixed, resolution rate) but the public API does not yet expose those as a single Analytics endpoint. For deterministic per-PR ingestion the recommended pattern is: configure the Security Reviewer agent to push findings to your issue tracker (Jira / ADO Boards / Linear) via MCP, then read from there. Both agents run on Cloud Agents and can use customer-hosted compute via self-hosted Cloud Agents.",
    ownerSystem: "Cursor",
    apiEndpoints: [
      {
        label: "Security Agents · Product Docs",
        docsUrl: "https://cursor.com/docs/security-agents",
        method: "GET",
        path: "(dashboard + automations platform)",
        responseFields: [
          "(dashboard-only) vulnerabilities_found",
          "(dashboard-only) issues_fixed",
          "(dashboard-only) resolution_rate",
        ],
        availability: "Beta · Teams + Enterprise · Cloud Agents required",
      },
      {
        label: "Cloud Agents API · List Agents",
        docsUrl: "https://cursor.com/docs/cloud-agent/api/endpoints",
        method: "GET",
        path: "/v1/agents",
        responseFields: [
          "data[].id",
          "data[].name",
          "data[].latestRunId",
          "data[].url",
          "data[].createdAt",
        ],
        availability: "Public Beta · all plans",
      },
      {
        label: "Cloud Agents API · List Runs",
        docsUrl:
          "https://cursor.com/docs/cloud-agent/api/endpoints#list-runs",
        method: "GET",
        path: "/v1/agents/{agentId}/runs",
        responseFields: [
          "data[].id",
          "data[].status",
          "data[].startedAt",
          "data[].finishedAt",
          "data[].summary",
        ],
        availability: "Public Beta · all plans",
      },
      {
        label: "Cloud Agents API · Get A Run",
        docsUrl:
          "https://cursor.com/docs/cloud-agent/api/endpoints#get-a-run",
        method: "GET",
        path: "/v1/agents/{agentId}/runs/{runId}",
        responseFields: [
          "id",
          "status",
          "result",
          "summary",
          "artifacts[]",
        ],
        availability: "Public Beta · all plans",
      },
      {
        label: "Cloud Agents API · List Artifacts",
        docsUrl:
          "https://cursor.com/docs/cloud-agent/api/endpoints#list-artifacts",
        method: "GET",
        path: "/v1/agents/{agentId}/artifacts",
        responseFields: ["data[].path", "data[].size", "data[].createdAt"],
        availability: "Public Beta · all plans",
        derived: true,
      },
    ],
  },
  /* -- Customer SDLC owned -------------------------------------------- */
  {
    metric: "PR Status",
    prototypeField: "pullRequestMetric.status",
    currentDemoSource: "MockDataProvider",
    realWorldSource: "Azure DevOps Git REST API",
    collectionMethod:
      "Pull PR records by repo / project / date range from /git/repositories/{repositoryId}/pullrequests. Use `searchCriteria.status` (active / completed / abandoned / all) to filter by lifecycle. Pull a single PR via /git/pullrequests/{pullRequestId} or /git/repositories/{repo}/pullrequests/{pullRequestId}.",
    joinKeys: ["PR id", "repository id", "author identity descriptor", "commit SHA"],
    caveats:
      "Azure DevOps PR status is `active` / `completed` / `abandoned`. The prototype normalizes these to merged / open / closed / draft.",
    ownerSystem: "Azure DevOps",
    apiEndpoints: [
      {
        label: "Azure DevOps · Get Pull Requests By Project",
        docsUrl:
          "https://learn.microsoft.com/en-us/rest/api/azure/devops/git/pull-requests/get-pull-requests-by-project",
        method: "GET",
        path:
          "/{organization}/{project}/_apis/git/pullrequests?api-version=7.2-preview.2",
        responseFields: [
          "value[].pullRequestId",
          "value[].status",
          "value[].title",
          "value[].sourceRefName",
          "value[].targetRefName",
          "value[].mergeStatus",
          "value[].closedDate",
        ],
      },
      {
        label: "Azure DevOps · Get Pull Request",
        docsUrl:
          "https://learn.microsoft.com/en-us/rest/api/azure/devops/git/pull-requests/get-pull-request",
        method: "GET",
        path:
          "/{organization}/{project}/_apis/git/repositories/{repositoryId}/pullrequests/{pullRequestId}?api-version=7.2-preview.2",
        responseFields: [
          "pullRequestId",
          "status",
          "lastMergeSourceCommit.commitId",
          "createdBy.uniqueName",
          "creationDate",
        ],
      },
    ],
  },
  {
    metric: "PR Author / Reviewers / Comments",
    prototypeField: "pullRequestMetric.reviewerComments",
    currentDemoSource: "MockDataProvider",
    realWorldSource: "Azure DevOps Git REST API",
    collectionMethod:
      "List reviewers via /git/repositories/{repo}/pullRequests/{prId}/reviewers. List comment threads via /git/repositories/{repo}/pullRequests/{prId}/threads — count thread comments (excluding system threads) to derive `reviewerComments`.",
    joinKeys: ["PR id", "thread id", "reviewer identity descriptor"],
    caveats:
      "System threads (auto-generated by ADO) should be filtered out so `reviewerComments` reflects human reviewer activity.",
    ownerSystem: "Azure DevOps",
    apiEndpoints: [
      {
        label: "Azure DevOps · Pull Request Reviewers · List",
        docsUrl:
          "https://learn.microsoft.com/en-us/rest/api/azure/devops/git/pull-request-reviewers/list",
        method: "GET",
        path:
          "/{organization}/{project}/_apis/git/repositories/{repositoryId}/pullRequests/{pullRequestId}/reviewers?api-version=7.2-preview.1",
        responseFields: [
          "value[].displayName",
          "value[].uniqueName",
          "value[].vote",
          "value[].isRequired",
        ],
      },
      {
        label: "Azure DevOps · Pull Request Threads · List",
        docsUrl:
          "https://learn.microsoft.com/en-us/rest/api/azure/devops/git/pull-request-threads/list",
        method: "GET",
        path:
          "/{organization}/{project}/_apis/git/repositories/{repositoryId}/pullRequests/{pullRequestId}/threads?api-version=7.2-preview.1",
        responseFields: [
          "value[].id",
          "value[].status",
          "value[].comments[].content",
          "value[].comments[].author.uniqueName",
          "value[].publishedDate",
        ],
      },
    ],
  },
  {
    metric: "Commit SHA / Branch / Repo",
    prototypeField: "pullRequestMetric.commitShas",
    currentDemoSource: "MockDataProvider",
    realWorldSource: "Azure DevOps Git REST API",
    collectionMethod:
      "List PR commits via /git/repositories/{repo}/pullRequests/{prId}/commits. List branches via /git/repositories/{repo}/refs?filter=heads. List repos via /git/repositories.",
    joinKeys: ["commit id", "repository id", "branch (refName)", "PR id"],
    caveats:
      "ADO commit author identity (`commit.author.email`) is the Git commit author, which may differ from the Cursor user's email — the identity map resolves this join.",
    ownerSystem: "Azure DevOps",
    apiEndpoints: [
      {
        label: "Azure DevOps · Pull Request Commits · Get Pull Request Commits",
        docsUrl:
          "https://learn.microsoft.com/en-us/rest/api/azure/devops/git/pull-request-commits/get-pull-request-commits",
        method: "GET",
        path:
          "/{organization}/{project}/_apis/git/repositories/{repositoryId}/pullRequests/{pullRequestId}/commits?api-version=7.2-preview.1",
        responseFields: [
          "value[].commitId",
          "value[].author.email",
          "value[].author.date",
          "value[].comment",
        ],
      },
      {
        label: "Azure DevOps · Refs · List",
        docsUrl:
          "https://learn.microsoft.com/en-us/rest/api/azure/devops/git/refs/list",
        method: "GET",
        path:
          "/{organization}/{project}/_apis/git/repositories/{repositoryId}/refs?filter=heads&api-version=7.2-preview.2",
        responseFields: [
          "value[].name",
          "value[].objectId",
          "value[].creator.uniqueName",
        ],
      },
      {
        label: "Azure DevOps · Repositories · List",
        docsUrl:
          "https://learn.microsoft.com/en-us/rest/api/azure/devops/git/repositories/list",
        method: "GET",
        path:
          "/{organization}/{project}/_apis/git/repositories?api-version=7.2-preview.1",
        responseFields: [
          "value[].id",
          "value[].name",
          "value[].defaultBranch",
          "value[].project.name",
        ],
      },
    ],
  },
  {
    metric: "Work Item / Ticket Linkage",
    prototypeField: "(not displayed today)",
    currentDemoSource: "MockDataProvider",
    realWorldSource: "Azure DevOps Boards + Git REST API",
    collectionMethod:
      "Get PR-to-work-item links via /git/repositories/{repo}/pullRequests/{prId}/workitems. Pull the underlying work item via /wit/workitems/{id}?$expand=relations.",
    joinKeys: ["work item id", "PR id", "branch", "commit id"],
    caveats:
      "Linkage quality depends on team process and branch/commit hygiene — teams that don't link PRs to work items will produce sparse coverage.",
    ownerSystem: "Azure Boards / Jira",
    apiEndpoints: [
      {
        label:
          "Azure DevOps · Pull Request Work Items · List",
        docsUrl:
          "https://learn.microsoft.com/en-us/rest/api/azure/devops/git/pull-request-work-items/list",
        method: "GET",
        path:
          "/{organization}/{project}/_apis/git/repositories/{repositoryId}/pullRequests/{pullRequestId}/workitems?api-version=7.2-preview.1",
        responseFields: ["value[].id", "value[].url"],
      },
      {
        label: "Azure DevOps · Work Items · Get Work Item",
        docsUrl:
          "https://learn.microsoft.com/en-us/rest/api/azure/devops/wit/work-items/get-work-item",
        method: "GET",
        path:
          "/{organization}/{project}/_apis/wit/workitems/{id}?$expand=relations&api-version=7.2-preview.3",
        responseFields: [
          "id",
          "fields['System.WorkItemType']",
          "fields['System.State']",
          "fields['System.AssignedTo']",
          "relations[]",
        ],
      },
    ],
  },
  {
    metric: "CI Status",
    prototypeField: "pullRequestMetric.ciStatus",
    currentDemoSource: "MockDataProvider",
    realWorldSource: "Azure Pipelines (Builds / Runs REST API)",
    collectionMethod:
      "List builds by commit via /build/builds?commitId={sha} OR list pipeline runs via /pipelines/{pipelineId}/runs. Map `result` to passed / failed / pending. Branch-policy CI links from PR status checks are surfaced via /git/repositories/{repo}/pullRequests/{prId}/statuses.",
    joinKeys: ["build id", "commit id", "PR id", "repository id"],
    caveats:
      "Many customers run multiple pipelines per PR — the dashboard should aggregate the final required check rather than individual run results.",
    ownerSystem: "Azure Pipelines / CI",
    apiEndpoints: [
      {
        label: "Azure Pipelines · Builds · List",
        docsUrl:
          "https://learn.microsoft.com/en-us/rest/api/azure/devops/build/builds/list",
        method: "GET",
        path:
          "/{organization}/{project}/_apis/build/builds?api-version=7.2-preview.7",
        responseFields: [
          "value[].id",
          "value[].buildNumber",
          "value[].status",
          "value[].result",
          "value[].sourceVersion",
          "value[].finishTime",
        ],
      },
      {
        label: "Azure Pipelines · Runs · List",
        docsUrl:
          "https://learn.microsoft.com/en-us/rest/api/azure/devops/pipelines/runs/list",
        method: "GET",
        path:
          "/{organization}/{project}/_apis/pipelines/{pipelineId}/runs?api-version=7.2-preview.1",
        responseFields: [
          "value[].id",
          "value[].state",
          "value[].result",
          "value[].finishedDate",
        ],
      },
      {
        label: "Azure DevOps · Pull Request Statuses · List",
        docsUrl:
          "https://learn.microsoft.com/en-us/rest/api/azure/devops/git/pull-request-statuses/list",
        method: "GET",
        path:
          "/{organization}/{project}/_apis/git/repositories/{repositoryId}/pullRequests/{pullRequestId}/statuses?api-version=7.2-preview.1",
        responseFields: [
          "value[].state",
          "value[].context.name",
          "value[].targetUrl",
        ],
      },
    ],
  },
  {
    metric: "Security Scan Status",
    prototypeField: "pullRequestMetric.securityScanStatus",
    currentDemoSource: "MockDataProvider",
    realWorldSource: "Snyk REST API (canonical) — Cursor Security Agents (Beta) as a Cursor-side alternative",
    collectionMethod:
      "Snyk's REST API (recommended version 2024-10-15) is the chosen scanner for this dashboard. Pull all open issues for an org via `GET /rest/orgs/{org_id}/issues?version=2024-10-15` (since April 2025 this includes Snyk Code / SAST issues alongside Open Source / Container / IaC). Filter by `effective_severity_level` (`critical | high | medium | low`) and group by the issue's project, then map project → repo → branch → PR via the project's `target` (which carries the SCM repo url and ref). For per-PR check status the Snyk SCM integration also writes a check-run on the PR — read it back from Azure DevOps via `/git/repositories/{repo}/pullRequests/{prId}/statuses`. Severity-to-tri-state mapping: any `critical` → `blocked`; any `high` → `blocked` if policy is set to fail-on-high, else `warnings`; only `medium`/`low` → `warnings`; zero issues on a scanned project → `clean`; project never tested → `not_scanned`.",
    joinKeys: ["snyk org_id", "snyk project_id", "target.url (repo)", "target.branch", "commit SHA", "PR id"],
    caveats:
      "Authentication is `Authorization: token <SNYK_API_TOKEN>` from a service-account user with `View Organization (org.read)` permission. REST is date-versioned (`version=YYYY-MM-DD`); pin to `2024-10-15` (current GA recommendation) and re-pin only after testing. The Findings API (`GET /rest/orgs/{org_id}/tests/{test_id}/findings`) is Early Access and useful for per-test detail; for executive roll-ups the Issues API is the right grain. Severity thresholds and the exact `blocked` vs `warnings` cut-off must be agreed with the customer's AppSec policy and lives in `lib/data/normalize/normalizeSecurity.ts`.",
    ownerSystem: "Security scanner",
    apiEndpoints: [
      {
        label: "Snyk REST API · Get issues by org ID",
        docsUrl: "https://docs.snyk.io/snyk-api/reference/issues",
        method: "GET",
        path: "https://api.snyk.io/rest/orgs/{org_id}/issues?version=2024-10-15&limit=100",
        responseFields: [
          "data[].id",
          "data[].attributes.title",
          "data[].attributes.type", // package_vulnerability | license | code | iac | container
          "data[].attributes.effective_severity_level", // critical | high | medium | low
          "data[].attributes.status", // open | resolved | ignored
          "data[].attributes.created_at",
          "data[].attributes.coordinates[].representations[].source_location.file",
          "data[].relationships.scan_item.data.id", // project_id (when scan_item.type === 'project')
          "links.next",
        ],
        availability: "All plans · token auth (org.read)",
      },
      {
        label: "Snyk REST API · Get an issue (single)",
        docsUrl: "https://docs.snyk.io/snyk-api/reference/issues",
        method: "GET",
        path: "https://api.snyk.io/rest/orgs/{org_id}/issues/{issue_id}?version=2024-10-15",
        responseFields: [
          "data.id",
          "data.attributes.title",
          "data.attributes.effective_severity_level",
          "data.attributes.problems[].id", // CVE / CWE / SNYK-* identifiers
          "data.attributes.coordinates[].remedies[]",
        ],
        availability: "All plans",
      },
      {
        label: "Snyk REST API · List projects (resolve project_id → repo)",
        docsUrl: "https://docs.snyk.io/snyk-api/reference/projects",
        method: "GET",
        path: "https://api.snyk.io/rest/orgs/{org_id}/projects?version=2024-10-15&limit=100",
        responseFields: [
          "data[].id",
          "data[].attributes.name",
          "data[].attributes.target_reference", // branch
          "data[].attributes.business_criticality",
          "data[].relationships.target.data.id", // → /targets/{id} for repo url
        ],
        availability: "All plans",
      },
      {
        label: "Snyk REST API · Get findings for a test (Early Access)",
        docsUrl: "https://docs.snyk.io/snyk-api/reference/findings",
        method: "GET",
        path: "https://api.snyk.io/rest/orgs/{org_id}/tests/{test_id}/findings?version=2024-10-15&limit=100",
        responseFields: [
          "data[].id",
          "data[].attributes.severity",
          "data[].attributes.finding_type",
          "data[].attributes.message",
        ],
        availability: "Early Access · token auth",
      },
      {
        label: "Snyk REST API · Get issues by group ID (multi-org rollup)",
        docsUrl: "https://docs.snyk.io/snyk-api/reference/issues",
        method: "GET",
        path: "https://api.snyk.io/rest/groups/{group_id}/issues?version=2024-10-15&limit=100",
        responseFields: [
          "data[].id",
          "data[].attributes.effective_severity_level",
          "data[].relationships.organization.data.id",
          "data[].relationships.scan_item.data.id",
        ],
        availability: "Group-tier customers",
        derived: true,
      },
    ],
  },
  {
    metric: "Deployment Status",
    prototypeField: "pullRequestMetric.deploymentStatus",
    currentDemoSource: "MockDataProvider",
    realWorldSource:
      "Azure Pipelines Releases / Deployments (or Harness / Spinnaker / ServiceNow / internal release tooling)",
    collectionMethod:
      "List releases via /release/releases. List deployments via /release/deployments — filter by `deploymentStatus` and join on `release.artifacts[].definitionReference.version.id` ↔ commit / build. The `rolled_back` value in the dashboard's `DeploymentStatus` enum is derived: a deployment whose `reason === 'redeployTrigger'` (or whose `attempt > 1` for the same release environment) is treated as a rollback. See the dedicated `Rollback Detection` row for full details.",
    joinKeys: ["release id", "deployment id", "commit id", "service name", "timestamp"],
    caveats:
      "Production attribution may require service/repo mapping — many customers use a separate CMDB (e.g. ServiceNow) to resolve service → repo ownership. The classic Releases API lives on the `vsrm.dev.azure.com` host (not `dev.azure.com`).",
    ownerSystem: "Release tooling",
    apiEndpoints: [
      {
        label: "Azure Pipelines Releases · List Releases",
        docsUrl:
          "https://learn.microsoft.com/en-us/rest/api/azure/devops/release/releases/list",
        method: "GET",
        path:
          "https://vsrm.dev.azure.com/{organization}/{project}/_apis/release/releases?api-version=7.2-preview.8",
        responseFields: [
          "value[].id",
          "value[].name",
          "value[].status",
          "value[].environments[].status",
          "value[].artifacts[].definitionReference.version.id",
        ],
      },
      {
        label: "Azure Pipelines Releases · List Deployments",
        docsUrl:
          "https://learn.microsoft.com/en-us/rest/api/azure/devops/release/deployments/list",
        method: "GET",
        path:
          "https://vsrm.dev.azure.com/{organization}/{project}/_apis/release/deployments?api-version=7.2-preview.2",
        responseFields: [
          "value[].id",
          "value[].deploymentStatus",
          "value[].reason",
          "value[].attempt",
          "value[].release.id",
          "value[].releaseEnvironment.name",
          "value[].completedOn",
        ],
      },
    ],
  },
  {
    metric: "Rollback Detection",
    prototypeField: "pullRequestMetric.deploymentStatus === 'rolled_back'",
    currentDemoSource: "MockDataProvider",
    realWorldSource:
      "Azure Pipelines Releases (primary, technical signal) — or ServiceNow Change Management (process signal). Both can be combined.",
    collectionMethod:
      "Two complementary paths — pick one based on the customer's source of truth, or run both for defense in depth: \n\n(1) Azure DevOps Releases — the technical signal. Azure DevOps has no dedicated `rollback` REST endpoint, so rollbacks are detected by inspecting the `reason` field on each deployment record returned from `GET /release/deployments`. A deployment with `reason === 'redeployTrigger'` (or `attempt > 1` against the same `releaseEnvironment` for an earlier `release.id`) is a rollback. The rollback action itself is performed via `Update Release Environment` (PATCH) against a prior release, or by calling `Create Release` with the prior `definitionId`. The `DeploymentReason` enum is defined as `none | manual | automated | scheduled | redeployTrigger`. \n\n(2) ServiceNow Change Management — the process signal. Pull change records via `GET /api/now/table/change_request` and filter for rollback/back-out activity. Recommended pattern: `category=Rollback` (or `u_change_subtype=Backout` if the customer extends the schema), or any change_request whose `parent` field references a prior change of `type=Standard` and whose `short_description` matches a rollback keyword set. Each change_request also carries a `backout_plan` field that documents the planned rollback procedure for the original change. Rollbacks executed under emergency change use `type=Emergency` and `state=4` (Cancelled) on the original change.",
    joinKeys: [
      "release id",
      "deployment id",
      "release environment id",
      "definition id",
      "service name",
      "servicenow sys_id",
      "servicenow cmdb_ci",
    ],
    caveats:
      "Pure YAML pipelines (no classic Releases) have no native rollback concept — teams typically re-run a previous pipeline run, redeploy a prior stage via the `Update Stage` endpoint, or roll forward. Direct PATCH against ServiceNow's `state` field on `change_request` is known to return 200 without firing the change-state model in some configurations — for state transitions go through the supported transition endpoints or workflow API. Production-incident correlation (incidents within N minutes of a deploy) still belongs to incident-management tools (ServiceNow Incident, PagerDuty, Datadog) and is joined separately on service + time window — it is not the same signal as a rollback.",
    ownerSystem: "Release tooling",
    apiEndpoints: [
      {
        label: "Azure Pipelines Releases · List Deployments (rollback filter)",
        docsUrl:
          "https://learn.microsoft.com/en-us/rest/api/azure/devops/release/deployments/list",
        method: "GET",
        path:
          "https://vsrm.dev.azure.com/{organization}/{project}/_apis/release/deployments?deploymentStatus=succeeded&api-version=7.1",
        responseFields: [
          "value[].reason  // filter === 'redeployTrigger'",
          "value[].attempt // > 1 indicates redeploy",
          "value[].release.id",
          "value[].releaseEnvironment.id",
          "value[].completedOn",
          "value[].requestedFor.uniqueName",
        ],
        derived: true,
      },
      {
        label: "Azure Pipelines Releases · Update Release Environment (trigger rollback)",
        docsUrl:
          "https://learn.microsoft.com/en-us/rest/api/azure/devops/release/releases/update-release-environment",
        method: "PATCH",
        path:
          "https://vsrm.dev.azure.com/{organization}/{project}/_apis/release/releases/{releaseId}/environments/{environmentId}?api-version=7.2-preview.7",
        responseFields: [
          "id",
          "status",
          "deploySteps[].requestedFor.uniqueName",
          "deploySteps[].reason",
        ],
      },
      {
        label: "Azure Pipelines Releases · Create Release (redeploy a prior definition)",
        docsUrl:
          "https://learn.microsoft.com/en-us/rest/api/azure/devops/release/releases/create",
        method: "POST",
        path:
          "https://vsrm.dev.azure.com/{organization}/{project}/_apis/release/releases?api-version=7.2-preview.8",
        responseFields: [
          "id",
          "name",
          "status",
          "artifacts[].definitionReference.version.id",
        ],
      },
      {
        label: "ServiceNow · List Change Requests (Table API, rollback filter)",
        docsUrl:
          "https://developer.servicenow.com/dev.do#!/reference/api/xanadu/rest/c_TableAPI",
        method: "GET",
        path:
          "https://{instance}.service-now.com/api/now/table/change_request?sysparm_query=category=Rollback^ORcategory=Backout^ORshort_descriptionLIKErollback&sysparm_fields=sys_id,number,type,state,category,short_description,backout_plan,cmdb_ci,parent,start_date,end_date,closed_at",
        responseFields: [
          "result[].sys_id",
          "result[].number",
          "result[].type",       // Standard | Normal | Emergency
          "result[].state",      // -5..7 — see ServiceNow docs
          "result[].category",
          "result[].cmdb_ci",    // service / configuration item join key
          "result[].parent",     // → original change being rolled back
          "result[].backout_plan",
          "result[].start_date",
          "result[].closed_at",
        ],
        availability: "Any ServiceNow instance with ITSM Change",
      },
      {
        label: "ServiceNow · Get a Change Request",
        docsUrl:
          "https://developer.servicenow.com/dev.do#!/reference/api/xanadu/rest/c_TableAPI",
        method: "GET",
        path:
          "https://{instance}.service-now.com/api/now/table/change_request/{sys_id}",
        responseFields: [
          "result.sys_id",
          "result.number",
          "result.type",
          "result.state",
          "result.implementation_plan",
          "result.backout_plan",
          "result.test_plan",
          "result.cmdb_ci",
          "result.assignment_group",
        ],
      },
      {
        label: "ServiceNow · Create Rollback Change (when initiating a rollback)",
        docsUrl:
          "https://developer.servicenow.com/dev.do#!/reference/api/xanadu/rest/c_TableAPI",
        method: "POST",
        path:
          "https://{instance}.service-now.com/api/now/table/change_request",
        responseFields: [
          "result.sys_id",
          "result.number",
          "result.state",
        ],
      },
    ],
  },
  {
    metric: "Production Incidents",
    prototypeField: "(future — joined to deployment timestamp)",
    currentDemoSource: "MockDataProvider",
    realWorldSource:
      "ServiceNow, PagerDuty, Datadog, or internal incident management",
    collectionMethod:
      "Pull incidents (created / acknowledged / resolved timestamps, severity, affected service) and correlate against deployments by `service name + time window`. Rollbacks themselves come from release tooling (see the `Rollback Detection` row above) — incident-management systems supply the *outcome* signal that explains *why* a rollback was triggered.",
    joinKeys: [
      "service name",
      "release id",
      "deployment timestamp",
      "incident timestamp",
    ],
    caveats:
      "Attribution may be probabilistic and should be treated carefully. Customers without a CMDB-style service-to-repo mapping cannot reliably attribute incidents back to the originating PR.",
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
