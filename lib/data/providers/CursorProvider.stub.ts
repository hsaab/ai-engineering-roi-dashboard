import type { DataProvider } from "@/lib/data/providers/DataProvider";
import type {
  DataSourceDefinition,
  DeveloperWeeklyMetric,
  IdentityMapRecord,
  PullRequestMetric,
} from "@/lib/data/types";

/**
 * CursorProvider (STUB — not yet implemented)
 * -----------------------------------------------------------------------
 * In production this provider would pull the *AI side of the equation*
 * from Cursor's APIs. It is intentionally unimplemented; the file exists
 * to document the integration surface area so it can be filled in
 * without rewriting calling code.
 *
 * What it would fetch:
 *   - Cursor spend per user / team / time period
 *   - Usage events per user / time period
 *   - Model usage (premium vs non-premium token share)
 *   - Agent runs / agent edit events
 *   - Context usage signals (where available)
 *   - AI-assisted committed code attribution (commit-level)
 *   - Bugbot / automated review findings, if enabled
 *
 * Real-world source systems:
 *   - Cursor Admin API
 *   - Cursor Analytics API
 *   - Cursor AI Code Tracking API
 *   - Bugbot / automated review outputs
 *
 * Join keys (used when composing with DevOps data):
 *   - developer email
 *   - repo
 *   - commit SHA
 *   - time window
 *   - PR URL (when available)
 *
 * Credentials required to enable in production:
 *   - Cursor team/admin API key
 *   - Enterprise/team permissions where applicable
 *   - Network egress to Cursor API endpoints from the dashboard runtime
 *
 * Likely API/export mechanism:
 *   - Authenticated HTTPS REST pulls on a schedule
 *   - Optional: bulk export to object storage if available on the plan
 *
 * Once implemented, raw responses should be passed through
 * `normalizeCursor` so the dashboard sees normalized records.
 */
export class CursorProvider implements DataProvider {
  constructor(private readonly _config: { apiKey: string; teamId?: string }) {
    // The real implementation would store credentials, set up an HTTP client,
    // configure pagination state, etc.
  }

  async getDeveloperWeeklyMetrics(): Promise<DeveloperWeeklyMetric[]> {
    throw new Error(
      "CursorProvider is a stub. See file header for the planned integration surface.",
    );
  }

  async getPullRequestMetrics(): Promise<PullRequestMetric[]> {
    throw new Error(
      "CursorProvider does not directly own PR-level records — it only attributes AI code to PRs returned by AzureDevOpsProvider.",
    );
  }

  async getDataSources(): Promise<DataSourceDefinition[]> {
    throw new Error(
      "Data source definitions are static metadata, not fetched from Cursor. See `lib/sourceMap.ts`.",
    );
  }

  async getIdentityMap(): Promise<IdentityMapRecord[]> {
    throw new Error(
      "Identity mapping is owned by the customer's IAM/SSO + DevOps configuration, not by Cursor.",
    );
  }
}
