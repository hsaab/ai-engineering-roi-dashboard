import type { DataProvider } from "@/lib/data/providers/DataProvider";
import type {
  DataSourceDefinition,
  DeveloperWeeklyMetric,
  IdentityMapRecord,
  PullRequestMetric,
} from "@/lib/data/types";

/**
 * ReleaseProvider (STUB — not yet implemented)
 * -----------------------------------------------------------------------
 * In production this provider would pull release/deployment outcomes
 * from whatever release tooling the customer uses. It is intentionally
 * unimplemented; the file exists to document the integration surface.
 *
 * What it would fetch:
 *   - Deployment status (deployed / failed / rolled back)
 *   - Deployment environment (staging / production / other)
 *   - Release id and timestamp
 *   - Production deployment counts per developer/team
 *   - Rollback status
 *   - Incident linkage if available (joined separately on service/release/time)
 *
 * Real-world source systems:
 *   - Azure Pipelines Releases
 *   - GitHub Actions environments
 *   - Harness
 *   - Spinnaker
 *   - ServiceNow (release/change records)
 *   - Customer-internal release tooling
 *
 * Join keys:
 *   - commit SHA
 *   - PR id
 *   - release id
 *   - repo
 *   - service name
 *   - deployment timestamp
 *
 * Credentials required to enable in production:
 *   - Release/deployment system read access
 *   - ServiceNow or release-system access if applicable
 *   - Service-to-repo ownership mapping for production attribution
 *
 * Likely API/export mechanism:
 *   - REST API pulls per release pipeline / environment
 *   - Optional: webhook subscription for fresh deployment events
 *
 * Once implemented, raw responses should be passed through
 * `normalizeRelease` so PR records get a uniform `deploymentStatus` and
 * developer-week rows get an accurate `productionDeployments` count.
 */
export class ReleaseProvider implements DataProvider {
  constructor(
    private readonly _config: {
      vendor: "azure-pipelines" | "harness" | "spinnaker" | "servicenow" | "github" | "other";
      apiToken: string;
    },
  ) {}

  async getDeveloperWeeklyMetrics(): Promise<DeveloperWeeklyMetric[]> {
    throw new Error("Release provider only contributes outcome signals; not directly per-developer.");
  }

  async getPullRequestMetrics(): Promise<PullRequestMetric[]> {
    throw new Error(
      "ReleaseProvider is a stub. See file header for the planned integration surface.",
    );
  }

  async getDataSources(): Promise<DataSourceDefinition[]> {
    throw new Error("Data source definitions are static metadata. See `lib/sourceMap.ts`.");
  }

  async getIdentityMap(): Promise<IdentityMapRecord[]> {
    throw new Error("Identity mapping is owned by IAM + DevOps configuration.");
  }
}
