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
 *   - Azure Pipelines Releases (primary)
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
 * Rollback detection — two complementary paths (pick one based on the
 * customer's source of truth, or run both for defense in depth):
 *
 * (1) Azure DevOps Releases (technical signal):
 *   Azure DevOps does NOT expose a dedicated `rollback` endpoint. The
 *   classic Releases API surfaces rollbacks via the `reason` field on
 *   each deployment record, with the `DeploymentReason` enum
 *   (`none | manual | automated | scheduled | redeployTrigger`). To
 *   detect a rollback, pull deployments from
 *     GET https://vsrm.dev.azure.com/{org}/{project}/_apis/release/deployments?api-version=7.1
 *   and treat any record with `reason === 'redeployTrigger'` (or
 *   `attempt > 1` against the same `releaseEnvironment`) as a rollback.
 *   To trigger a rollback programmatically, PATCH the prior release
 *   environment via
 *     PATCH https://vsrm.dev.azure.com/{org}/{project}/_apis/release/releases/{releaseId}/environments/{environmentId}?api-version=7.2-preview.7
 *   or POST a new release whose artifact version points at the prior
 *   build via
 *     POST https://vsrm.dev.azure.com/{org}/{project}/_apis/release/releases?api-version=7.2-preview.8
 *
 * (2) ServiceNow Change Management (process signal):
 *   ServiceNow has no dedicated rollback table — rollbacks are tracked
 *   as `change_request` rows. Pull them from the Table API:
 *     GET https://{instance}.service-now.com/api/now/table/change_request?sysparm_query=category=Rollback^ORcategory=Backout
 *     GET https://{instance}.service-now.com/api/now/table/change_request/{sys_id}
 *     POST https://{instance}.service-now.com/api/now/table/change_request   // when initiating a rollback
 *   Useful fields: `type` (Standard | Normal | Emergency), `state`,
 *   `category`, `cmdb_ci` (configuration item / service join key),
 *   `parent` (link to the original change being rolled back),
 *   `backout_plan`, `start_date`, `closed_at`. NB: direct PATCH on the
 *   `state` field can return 200 without firing the change-state model
 *   in some configurations — use the supported transition endpoints or
 *   workflow API for state changes.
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
