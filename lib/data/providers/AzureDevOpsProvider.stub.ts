import type { DataProvider } from "@/lib/data/providers/DataProvider";
import type {
  DataSourceDefinition,
  DeveloperWeeklyMetric,
  IdentityMapRecord,
  PullRequestMetric,
} from "@/lib/data/types";

/**
 * AzureDevOpsProvider (STUB — not yet implemented)
 * -----------------------------------------------------------------------
 * In production this provider would pull the *delivery side of the
 * equation* from the customer's Azure DevOps tenant. It is intentionally
 * unimplemented; the file exists to document the integration surface
 * area so it can be filled in without rewriting calling code.
 *
 * What it would fetch:
 *   - Pull requests (status, author, reviewers, comments/threads)
 *   - Commits + commit metadata
 *   - Repositories and branches
 *   - Work item / Azure Boards ticket links
 *
 * Real-world source systems:
 *   - Azure DevOps REST APIs (Repos, Boards, Identities)
 *   - Optional: customer-managed Azure DevOps export
 *
 * Join keys:
 *   - developer email
 *   - Azure DevOps identity descriptor
 *   - repo + PR id + commit SHA
 *   - branch
 *   - work item id
 *   - time window
 *
 * Credentials required to enable in production:
 *   - Azure DevOps PAT or OAuth app registration
 *   - Project / repo read permissions
 *   - Work item read permissions
 *
 * Likely API/export mechanism:
 *   - REST API pulls (per-project, per-repo) scheduled hourly or daily
 *   - Optional: subscribe to service hook events for near-real-time
 *     freshness on PRs and pipelines
 *
 * Caveat: Azure DevOps is commonly used as a system of record for repos,
 * PRs, work items, and Azure Pipelines. Availability depends on the
 * customer's Azure DevOps permissions, project configuration, and
 * available APIs or exports.
 *
 * Once implemented, raw responses should be passed through
 * `normalizeAzureDevOps` so the dashboard sees normalized PR records.
 */
export class AzureDevOpsProvider implements DataProvider {
  constructor(
    private readonly _config: {
      organization: string;
      project: string;
      personalAccessToken: string;
    },
  ) {}

  async getDeveloperWeeklyMetrics(): Promise<DeveloperWeeklyMetric[]> {
    throw new Error(
      "AzureDevOps does not directly own developer-week records — it provides PR data that contributes to per-developer aggregation.",
    );
  }

  async getPullRequestMetrics(): Promise<PullRequestMetric[]> {
    throw new Error(
      "AzureDevOpsProvider is a stub. See file header for the planned integration surface.",
    );
  }

  async getDataSources(): Promise<DataSourceDefinition[]> {
    throw new Error(
      "Data source definitions are static metadata, not fetched from Azure DevOps. See `lib/sourceMap.ts`.",
    );
  }

  async getIdentityMap(): Promise<IdentityMapRecord[]> {
    throw new Error(
      "Identity mapping is owned by the customer's IAM/SSO + DevOps configuration. Azure DevOps identity descriptors typically feed *into* the map rather than owning it.",
    );
  }
}
