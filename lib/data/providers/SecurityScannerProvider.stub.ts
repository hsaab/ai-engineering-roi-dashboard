import type { DataProvider } from "@/lib/data/providers/DataProvider";
import type {
  DataSourceDefinition,
  DeveloperWeeklyMetric,
  IdentityMapRecord,
  PullRequestMetric,
} from "@/lib/data/types";

/**
 * SecurityScannerProvider (STUB — not yet implemented)
 * -----------------------------------------------------------------------
 * In production this provider pulls security scan findings from the
 * customer's scanner. **This dashboard treats Snyk as the canonical
 * scanner**; other vendors (JFrog Xray, SonarQube, Checkmarx, Veracode)
 * are documented as alternatives in `lib/sourceMap.ts` but are not the
 * default integration target.
 *
 * What it fetches (Snyk):
 *   - All open issues for an org (Open Source / Code / Container / IaC),
 *     each with `effective_severity_level`, `status`, problem ids, and
 *     project/target relationships.
 *   - Project metadata to resolve `project_id` → repo url + branch.
 *   - Optional per-test findings (Early Access) when finer detail is
 *     needed for a single scan run.
 *
 * Snyk REST endpoints (recommended version `2024-10-15`, base
 * `https://api.snyk.io/rest`):
 *   - GET /orgs/{org_id}/issues                   — primary roll-up
 *   - GET /orgs/{org_id}/issues/{issue_id}        — single issue detail
 *   - GET /orgs/{org_id}/projects                 — project → repo join
 *   - GET /orgs/{org_id}/tests/{test_id}/findings — Early Access detail
 *   - GET /groups/{group_id}/issues               — multi-org rollup
 *
 * Authentication: `Authorization: token <SNYK_API_TOKEN>` from a
 * service-account user with `View Organization (org.read)`. REST is
 * date-versioned (`?version=YYYY-MM-DD`); pin to `2024-10-15`.
 *
 * Severity mapping → dashboard tri-state (`securityScanStatus`):
 *   - any `critical`                               → "blocked"
 *   - any `high` and policy is fail-on-high        → "blocked"
 *     otherwise                                    → "warnings"
 *   - only `medium` / `low`                        → "warnings"
 *   - zero issues on a scanned project             → "clean"
 *   - project never tested                         → "not_scanned"
 *
 * Cursor-side alternative (Beta): Cursor Security Agents. The Security
 * Reviewer runs per-PR and the Vulnerability Scanner runs on a cron.
 * Findings live in the Security Agents Dashboard and can be routed via
 * MCP/Slack/issue tracker. There is no public Analytics API endpoint
 * for security findings as of 2026-05-20; programmatic access is via
 * the Cloud Agents API (`GET /v1/agents`, `GET /v1/agents/{id}/runs`,
 * `GET /v1/agents/{id}/runs/{runId}`, `GET /v1/agents/{id}/artifacts`).
 * See https://cursor.com/docs/security-agents and
 * https://cursor.com/docs/cloud-agent/api/endpoints.
 *
 * Join keys (Snyk path):
 *   - snyk org_id + project_id
 *   - target.url (repo) + target.branch
 *   - commit SHA
 *   - PR id
 *
 * Credentials required to enable in production:
 *   - SNYK_API_TOKEN (service account, org.read scope)
 *   - SNYK_ORG_ID (and optionally SNYK_GROUP_ID for multi-org rollups)
 *   - Optional: Cursor API key + Cloud Agents enabled (for the
 *     Cursor Security Agents path)
 *
 * Likely API/export mechanism:
 *   - REST API pulls per Snyk org, paginated via `links.next`,
 *     scheduled hourly.
 *   - Optional: subscribe to Snyk webhooks (project-issue events) for
 *     near-real-time updates.
 *   - For Cursor Security Agents: poll Cloud Agents runs and parse
 *     summaries / artifacts, or read findings from the destination the
 *     agent was configured to push to (Slack channel, Jira / ADO Boards
 *     / Linear ticket queue, custom MCP target).
 *
 * Once implemented, raw responses should be passed through
 * `normalizeSecurity` so the dashboard sees a uniform
 * `securityScanStatus` per PR and `securityScanFailures` per dev-week.
 */
export class SecurityScannerProvider implements DataProvider {
  constructor(
    private readonly _config: {
      /**
       * Active vendor for this provider instance. Default integration
       * target is Snyk; other vendors are documented but not wired.
       */
      vendor:
        | "snyk"
        | "jfrog"
        | "sonarqube"
        | "checkmarx"
        | "veracode"
        | "cursor-security-agents"
        | "other";
      apiToken: string;
      /** Snyk org id — required when `vendor === "snyk"`. */
      snykOrgId?: string;
      /** Snyk group id — required for multi-org rollups. */
      snykGroupId?: string;
      /** Snyk REST API version, e.g. "2024-10-15". */
      snykApiVersion?: string;
    },
  ) {}

  async getDeveloperWeeklyMetrics(): Promise<DeveloperWeeklyMetric[]> {
    throw new Error("Security provider only contributes outcome signals; not directly per-developer.");
  }

  async getPullRequestMetrics(): Promise<PullRequestMetric[]> {
    throw new Error(
      "SecurityScannerProvider is a stub. See file header for the planned integration surface.",
    );
  }

  async getDataSources(): Promise<DataSourceDefinition[]> {
    throw new Error("Data source definitions are static metadata. See `lib/sourceMap.ts`.");
  }

  async getIdentityMap(): Promise<IdentityMapRecord[]> {
    throw new Error("Identity mapping is owned by IAM + DevOps configuration.");
  }
}
