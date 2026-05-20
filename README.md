# AI Engineering ROI Dashboard

A prototype executive dashboard that answers a single, very expensive question: **is AI coding spend converting into merged, production-quality engineering output, and where should leadership expand, coach, control, or investigate?**

> **Prototype positioning.** This is **not** an official Cursor product screen. It is **not** claiming Cursor has all of these numbers out of the box. It is a prototype showing the **target reporting layer** that combines Cursor data with customer SDLC data (Azure DevOps, CI/CD, security scanners, release tooling, work items). Today, it runs entirely on representative seed data.

---

## 1. What this demo shows

The dashboard renders seven pages from a single normalized data model:

| Page | What it shows |
| --- | --- |
| **Executive Overview** (`/`) | KPI tiles, spend-vs-quality trend, spend-by-team trend, merged-PR-by-team trend, 2×2 spend-vs-quality scatter, auto-generated executive readout. |
| **Team Trends** (`/teams`) | Per-team spend, quality, spend-per-merged-PR, AI code survival, and at-risk spend trends, plus a summary table with a team-level recommendation. |
| **Developer ROI** (`/developers`) | Sortable per-developer table with filters (team, ROI bucket, high spend, at risk, high context, search). Click a row to open the per-developer detail panel with spend / quality / AI-lines / PR-merge trends, recurring issues, bucket rationale, recommendation, and source lineage. |
| **PR Quality Signals** (`/prs`) | Per-PR table with AI share, Bugbot findings, CI status, security scan status, deployment status. Filters and charts (Bugbot trend, CI failure rate per developer, merged-vs-closed by developer, security failures by repo) update together. |
| **Raw Data & Calculations** (`/raw-data`) | Auditable developer-weekly and PR-level tables with CSV export, plus formula walkthroughs and a worked Quality Score example for any selected developer or PR. |
| **Data Sources** (`/data-sources`) | Current-mode and production-mode architecture cards, data readiness checklist, identity-mapping table, join strategy, and the verbatim metric-to-source mapping. |
| **Recommended Actions** (`/actions`) | Cards grouped by **Expand / Coach / Control / Investigate** with target, reason, supporting metrics, recommended action, expected outcome, and source signals. |

There is also an **AI Analyst chat** (floating bottom-right launcher on every page). It is powered by Claude Sonnet 4.6 and is grounded in a server-side snapshot of the dashboard so executives can ask natural-language questions like *"why is Blake flagged as Expensive Churn?"* or *"which team has the strongest AI ROI?"*. See [Section 12](#12-ai-analyst-chat) for setup.

The seed dataset contains **12 developers**, **6 teams**, **8 weeks of weekly metrics**, and **70+ pull requests** across **8 repos**, deliberately tuned to make every filter, chart, and bucket meaningful.

---

## 2. How to run locally

```bash
npm install
cp .env.example .env.local      # optional: only required for the AI Analyst chat
# edit .env.local and paste your Anthropic API key
npm run dev
# → http://localhost:3000
```

To verify a production-quality build:

```bash
npm run build       # static prerender of every dashboard page
npm start           # serve the build
npm run typecheck   # strict TypeScript check
npm run lint        # eslint
```

The dashboard itself requires no external APIs, credentials, or network access — it renders entirely from the bundled seed data. **Only the AI Analyst chat** (Section 12) needs an Anthropic API key in `.env.local`. Without that key, all seven dashboard pages still work normally; the chat panel surfaces a clear "key not configured" message.

---

## 3. How to deploy to Vercel

This is a stock Next.js 14 App Router project with no special runtime requirements:

```bash
npx vercel        # link or create the project
npx vercel --prod # deploy
```

Or push to a GitHub repo connected to a Vercel project — the project root and build command (`npm run build`) are auto-detected.

To enable the AI Analyst chat in the deployed app, add the Anthropic key in the Vercel dashboard under **Project → Settings → Environment Variables**:

| Name | Value | Environments |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | `sk-ant-…` | Production, Preview, Development |
| `ANTHROPIC_MODEL` *(optional)* | `claude-sonnet-4-6` | Production, Preview |

---

## 4. Current demo mode: MockDataProvider

Today the dashboard uses `MockDataProvider` (`lib/data/providers/MockDataProvider.ts`). It returns four arrays:

- `developerWeeklyMetrics` — 96 hand-tuned per-developer-per-week rows.
- `pullRequestMetrics` — 70+ hand-tuned PR records.
- `dataSources` — the metric-to-source mapping (re-exported from `lib/sourceMap.ts`).
- `identityMap` — fake identity records linking Cursor email, Azure DevOps email, Azure DevOps descriptor, and Git author email.

Every UI page calls `getDashboardData()` (`lib/data/getDashboardData.ts`), which composes the provider, computes team rollups and the executive summary, and returns a normalized `DashboardData` payload. **No component imports mock data directly.**

---

## 5. Future data integration plan

The dashboard is designed so that swapping from mock to real data requires no UI changes:

- All UI components consume **normalized application-level types** from `lib/data/types.ts`.
- All real-data sources implement the same `DataProvider` interface in `lib/data/providers/DataProvider.ts`.
- Raw provider responses pass through the `lib/data/normalize/*` layer, which produces the same normalized shapes.

Stub provider files document the integration surface for each system:

| Provider stub | What it would fetch | Real-world source |
| --- | --- | --- |
| `CursorProvider.stub.ts` | spend, usage events, model usage, agent runs / agent edits, context usage, AI-assisted committed code, Bugbot findings | Cursor Admin API, Cursor Analytics API, Cursor AI Code Tracking API, Bugbot |
| `AzureDevOpsProvider.stub.ts` | PRs (status, author, reviewers, comments), commits, repos, branches, work item links | Azure DevOps REST APIs / customer export |
| `CiCdProvider.stub.ts` | build / test / pipeline status, CI failure rate, durations, failed stages | Azure Pipelines, GitHub Actions, Jenkins, CircleCI, or customer CI/CD |
| `SecurityScannerProvider.stub.ts` | SAST, dependency, container findings, severities, policy violations | JFrog, Snyk, SonarQube, Checkmarx, Veracode, or customer scanner |
| `ReleaseProvider.stub.ts` | deployment status, environment, release id, prod deployment count, rollbacks, incident linkage | Azure Pipelines Releases, Harness, Spinnaker, ServiceNow, or internal release tooling |

The UI **does not need to change** when switching from mock to real providers — only `getDashboardData()` is updated to compose the real providers and run their outputs through `lib/data/normalize/*`.

---

## 6. Cursor-sourced fields

The following metric fields would be populated by Cursor APIs in production. They form the **AI usage and AI-code-attribution side** of the equation. Each entry below was **verified against the public Cursor docs on 2026-05-20** (see `lib/sourceMap.ts` for the full table and direct doc links rendered on the Data Sources page).

| Prototype field | Verified endpoint | Status |
| --- | --- | --- |
| `cursorSpendUsd` | `POST /teams/spend` (`teamMemberSpend[].spendCents` for current cycle) and `POST /teams/filtered-usage-events` (`usageEvents[].chargedCents`) for per-week granularity. [Docs](https://cursor.com/docs/account/teams/admin-api#get-spending-data). | ✅ Direct |
| `agentRuns` | `POST /teams/daily-usage-data` — sum `data[].agentRequests` (+ `composerRequests` for total AI events). [Docs](https://cursor.com/docs/account/teams/admin-api#get-daily-usage-data). | ✅ Direct |
| `premiumModelUsagePct` | `GET /analytics/by-user/models` returns per-model `messages`; **premium share is computed client-side** by classifying models. [Docs](https://cursor.com/docs/account/teams/analytics-api#model-usage-by-user). | ⚠️ Derived (no direct field) |
| `aiAssistedCommittedLines` | `GET /analytics/ai-code/commits` — sum `items[].tabLinesAdded + composerLinesAdded` per user/week, join to PRs via `commitHash`. [Docs](https://cursor.com/docs/account/teams/ai-code-tracking-api#get-ai-commit-metrics-json-paginated). | ✅ Direct · Enterprise + Alpha |
| `bugbotHighFindings` / `bugbotMediumFindings` / `bugbotLowFindings` | `GET /analytics/team/bugbot` — per-PR `data[].issues.by_severity.{high,medium,low}`. [Docs](https://cursor.com/docs/account/teams/analytics-api#bugbot-analytics). | ✅ Direct (requires Bugbot enabled — no `critical` tier in the public API) |

All endpoints above use Basic Authentication with an Admin-scoped API key (`crsr_…`, `admin:*` scope) and are Enterprise-only. Rate limits: most Admin API endpoints 20 req/min; most Analytics API endpoints 100 req/min. Daily-usage and filtered-usage-events data is aggregated hourly server-side — poll at most once per hour.

**Removed in 2026-05-20 audit:** the earlier `avgContextUsagePct` field was dropped from the data model because no public Cursor API exposes context-window utilization as a percent, and `bugbotCriticalFindings` was dropped because Cursor's Bugbot Analytics API exposes severity buckets `high`, `medium`, and `low` only.

See the verbatim mapping in `lib/sourceMap.ts` and the **API endpoint** column on the Data Sources page (`/data-sources`).

---

## 6b. Customer SDLC-sourced fields — Azure DevOps endpoints

The customer-SDLC side of the dashboard reads from Azure DevOps REST APIs (verified against the [Azure DevOps Services REST API 7.2 docs](https://learn.microsoft.com/en-us/rest/api/azure/devops) on 2026-05-20). All endpoints are scoped under `https://dev.azure.com/{organization}/{project}/_apis/...` and authenticated with a PAT or OAuth app.

| Prototype field | Verified endpoint |
| --- | --- |
| `prStatus` (merged / open / closed / draft) | [`GET /git/pullrequests`](https://learn.microsoft.com/en-us/rest/api/azure/devops/git/pull-requests/get-pull-requests-by-project) and [`GET /git/repositories/{repo}/pullrequests/{prId}`](https://learn.microsoft.com/en-us/rest/api/azure/devops/git/pull-requests/get-pull-request) — read `status`, `mergeStatus`, `closedDate`. |
| `reviewerCommentCount` | [`GET /git/repositories/{repo}/pullRequests/{prId}/threads`](https://learn.microsoft.com/en-us/rest/api/azure/devops/git/pull-request-threads/list) — count comments in non-system threads. Reviewers via [`/reviewers`](https://learn.microsoft.com/en-us/rest/api/azure/devops/git/pull-request-reviewers/list). |
| `commitShas` / branch / repo | [`GET /git/repositories/{repo}/pullRequests/{prId}/commits`](https://learn.microsoft.com/en-us/rest/api/azure/devops/git/pull-request-commits/get-pull-request-commits), [`GET /git/repositories/{repo}/refs?filter=heads`](https://learn.microsoft.com/en-us/rest/api/azure/devops/git/refs/list), [`GET /git/repositories`](https://learn.microsoft.com/en-us/rest/api/azure/devops/git/repositories/list). |
| Work item / ticket linkage | [`GET /git/repositories/{repo}/pullRequests/{prId}/workitems`](https://learn.microsoft.com/en-us/rest/api/azure/devops/git/pull-request-work-items/list) + [`GET /wit/workitems/{id}?$expand=relations`](https://learn.microsoft.com/en-us/rest/api/azure/devops/wit/work-items/get-work-item). |
| `ciStatus` | [`GET /build/builds`](https://learn.microsoft.com/en-us/rest/api/azure/devops/build/builds/list) or [`GET /pipelines/{id}/runs`](https://learn.microsoft.com/en-us/rest/api/azure/devops/pipelines/runs/list); branch-policy status checks via [`GET /git/repositories/{repo}/pullRequests/{prId}/statuses`](https://learn.microsoft.com/en-us/rest/api/azure/devops/git/pull-request-statuses/list). |
| `deploymentStatus` | [`GET /release/releases`](https://learn.microsoft.com/en-us/rest/api/azure/devops/release/releases/list) + [`GET /release/deployments`](https://learn.microsoft.com/en-us/rest/api/azure/devops/release/deployments/list); filter by `releaseEnvironment.name` for production. |
| Security scan status | Owned by the customer's scanner (JFrog / Snyk / SonarQube / Checkmarx / Veracode) — vendor-specific endpoints; no canonical ADO path. |

---

## 7. Customer SDLC-sourced fields

The following metric fields would be populated by the customer's SDLC stack. They form the **delivery and production-quality outcomes side** of the equation:

- `prsOpened`, `prsMerged`, `mergeRate`, `reviewerCommentCount`, `avgPrCycleTimeHours`, `reworkPrs` — Azure DevOps Repos
- `ciFailureRate` — Azure Pipelines or customer CI/CD
- `securityScanFailures` and PR-level `securityScanStatus` — customer scanner (JFrog, Snyk, SonarQube, Checkmarx, Veracode)
- `productionDeployments` and PR-level `deploymentStatus` — release tooling (Azure Pipelines Releases, Harness, Spinnaker, ServiceNow)
- Work item linkage — Azure Boards or Jira (not displayed today, listed for future use)

---

## 8. Azure DevOps integration assumptions

Azure DevOps is commonly used as the system of record for repos, pull requests, work items, and Azure Pipelines. Production access depends on the customer's Azure DevOps permissions, project configuration, and available APIs or exports.

Assumed integration shape:

- Azure DevOps PAT or OAuth app registration with project / repo read permissions.
- Work item read permissions (Boards / classic work items).
- Azure DevOps identity descriptors mapped to Cursor user emails via the identity map (Section 9).
- Service hook subscriptions (optional) for near-real-time PR and pipeline updates.
- REST API pulls (per-project, per-repo) scheduled hourly or daily.

---

## 9. Identity mapping and join strategy

Identity mapping is critical because Cursor usage is user/email-based, while DevOps activity may be represented as **Git commit author email**, **Azure DevOps identity descriptor**, or **service-account identity**. None of these are interchangeable.

The `identityMap` table holds the join keys for every developer:

```
cursorUserEmail
azureDevOpsUserEmail
azureDevOpsDescriptor
gitAuthorEmail
displayName + team
```

Join path (executive metric is joined back through these keys):

```
Cursor user email
  → identityMap lookup
  → Git author email / Azure DevOps identity descriptor
  → commit SHA
  → PR (Azure DevOps)
  → CI run (Azure Pipelines)
  → security scan (JFrog / Snyk / Sonar / Checkmarx / Veracode)
  → deployment / release (Azure Pipelines Releases / Harness / Spinnaker / ServiceNow)
```

In production, identity reconciliation is the first step of any incremental refresh.

---

## 10. Quality Score formula

Quality Score is a **configurable executive signal** — not absolute ground truth. In production the customer would tune weights to match their engineering standards. Implemented in `lib/metrics.ts`:

```
base                                     100
- 12 × high Bugbot findings              // public Bugbot API has no `critical` tier
-  3 × medium Bugbot findings
-  1 × low Bugbot findings
- 25 × CI failure rate
-  5 × rework PRs
-  8 × security scan failures
- min(10, reviewerCommentCount / 4)      // review friction penalty
+ min( 9, 3 × productionDeployments)     // deployment effectiveness bonus
+ 5 if mergeRate > 0.75                  // merge effectiveness bonus
clamp to [0, 100]
```

The Raw Data & Calculations page (`/raw-data`) renders this formula and shows a fully worked example for any selected developer or PR.

Other derived metrics:

- **Merge Rate** = `PRs merged / PRs opened`
- **Spend per Merged PR** = `Cursor spend / PRs merged`
- **AI Code Survival Rate** = `AI lines in merged PRs / AI lines in all PRs`
- **Spend at Risk** = sum of spend across developers in Expensive Churn or Investigate buckets
- **Estimated Savings Opportunity** = `0.30 × spend in Expensive Churn bucket` (conservative demo assumption)

---

## 11. How ROI buckets are calculated

Implemented in `lib/classify.ts`. Each developer is classified once at the window scope (8 weeks of summed spend / merged PRs / agent runs and windowed averages for rate fields). Order of evaluation matters — the most specific signals win:

1. **Expensive churn** — spend ≥ $1,500 AND (avg quality < 50 OR PRs merged < 13) AND (avg CI failure rate > 0.30 OR high-severity Bugbot findings ≥ 40). *Action: temporary premium model cap, plan mode, automated review.*
2. **Investigate** — AI volume not surviving (AI lines ≥ 6,000 with avg survival < 0.45) OR repeated security failures (≥ 8). *Action: review workflow, repo scope, rules, scanner feedback.*
3. **AI power user producing value** — spend ≥ $1,500 AND merged ≥ 20 AND avg quality ≥ 75 AND prod deploys ≥ 5. *Action: keep enabled, scale workflow as team best practice.*
4. **Efficient productive user** — spend < $1,500 AND avg quality ≥ 75 AND merged ≥ 15. *Action: keep enabled, share best practices.*
5. **Low adoption / monitor** — spend < $800 AND agent runs < 300 AND merged < 13. *Action: onboarding + enablement.*
6. **Coach** — anything else. Meaningful usage with inconsistent or improving quality. *Action: smaller PRs, plan mode, review checklist, pairing.*

The Recommended Actions page (`/actions`) translates these classifications into concrete leadership decisions grouped by **Expand / Coach / Control / Investigate**.

---

## 12. AI Analyst chat

A floating **"Ask the AI analyst"** launcher sits in the bottom-right of every page and opens a side panel that talks to Claude Sonnet 4.6. The model is grounded in a server-built JSON snapshot of the current dashboard (executive summary, all 12 developer roll-ups, all 6 teams, all 70+ PRs, recommendations, the metric-to-source map, and the identity map). It is instructed to:

- answer **only** from that snapshot,
- remind the user that the data is representative,
- attribute metrics to their owning system (Cursor vs Azure DevOps / CI/CD / scanner / release tooling) when relevant,
- and treat Quality Score as a *configurable* signal rather than ground truth.

**Setup**

1. Copy `.env.example` to `.env.local` (or just edit `.env.local`, which already exists with a placeholder).
2. Paste your Anthropic API key into `ANTHROPIC_API_KEY`. Keys are at [console.anthropic.com → Settings → Keys](https://console.anthropic.com/settings/keys).
3. Restart `npm run dev`. The key is read only on the server — it never reaches the browser.

```env
ANTHROPIC_API_KEY=sk-ant-...
# Optional: override the default model
# ANTHROPIC_MODEL=claude-sonnet-4-6
```

**Architecture**

- `app/api/chat/route.ts` — Node-runtime streaming endpoint. Reads the key from the environment, rebuilds the snapshot on every request, and pipes Claude's text deltas back to the client as plain UTF-8 text.
- `lib/chat/buildContext.ts` — builds the compact JSON snapshot + the metric definitions + the ROI bucket rules that the model reads.
- `components/AiChat.tsx` — the side panel with suggested prompts, streaming markdown rendering, message history, cancellation, and reset.
- `components/AiChatLauncher.tsx` — the floating launcher and panel open/close state.

**Failure modes (all handled inline in the panel)**

- Key missing or still the placeholder → friendly 503 message: "Set it in `.env.local` and restart the dev server."
- Invalid / rate-limited / network failure → Anthropic's error is streamed back as `[error] …` text inside the assistant bubble (no console errors, no crashes).

**Privacy / scope**

- The chat never sends the user's API key to the browser.
- The system prompt only includes the dashboard snapshot — no PII, no real names, no real customer data.
- The chat resets on page refresh; nothing is persisted server-side.

---

## Project structure

```
app/
  page.tsx                        ← Executive Overview
  teams/page.tsx                  ← Team Trends
  developers/                     ← Developer ROI + interactive client
  prs/                            ← PR Quality Signals + interactive client
  raw-data/                       ← Raw tables + worked Quality Score examples
  data-sources/page.tsx           ← Data lineage & integration plan
  actions/page.tsx                ← Recommended Actions
  layout.tsx                      ← Persistent banner, side nav, footer, AI launcher
  api/
    chat/route.ts                 ← Streaming proxy to Claude Sonnet 4.6

components/                       ← shared UI: KpiCard, BucketBadge, StatusBadge,
                                    SourceBadge, MetricTooltip, DeveloperTable,
                                    RawDataTable, DataSourceTable, TrendChart,
                                    SpendQualityScatter, ActionCard, FormulaCard,
                                    DeveloperDetailPanel, DataLineageCard,
                                    AiChat, AiChatLauncher, ...

lib/
  data/
    types.ts                      ← normalized application-level types
    getDashboardData.ts           ← composition entry point
    providers/
      DataProvider.ts             ← provider interface
      MockDataProvider.ts         ← only provider used today
      CursorProvider.stub.ts      ← stubs documenting future integrations
      AzureDevOpsProvider.stub.ts
      CiCdProvider.stub.ts
      SecurityScannerProvider.stub.ts
      ReleaseProvider.stub.ts
    normalize/                    ← placeholder normalize functions per source
    mock/                         ← seed data (12 devs × 8 weeks, 70+ PRs)
  chat/
    buildContext.ts               ← compact snapshot fed to Claude
  metrics.ts                      ← Quality Score, merge rate, survival, etc.
  classify.ts                     ← ROI bucket classifier
  sourceMap.ts                    ← metric-to-source mapping
  utils.ts                        ← formatters + class composer
  colors.ts                       ← chart palette

.env.example                      ← template for the Anthropic API key
.env.local                        ← real key lives here (gitignored)
```

---

## Disclaimer

Prototype dashboard using representative data. Cursor metrics would come from Cursor APIs. PR, CI/CD, security, deployment, and work-item outcomes would come from customer SDLC systems such as Azure DevOps, Azure Pipelines, security scanners, and release tooling. No real customer data is represented.
