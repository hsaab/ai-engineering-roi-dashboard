import type { DataProvider } from "@/lib/data/providers/DataProvider";
import type {
  DataSourceDefinition,
  DeveloperWeeklyMetric,
  IdentityMapRecord,
  PullRequestMetric,
} from "@/lib/data/types";

/**
 * CiCdProvider (STUB — not yet implemented)
 * -----------------------------------------------------------------------
 * In production this provider would pull pipeline outcomes from whatever
 * CI/CD tooling the customer uses. It is intentionally unimplemented;
 * the file exists to document the integration surface.
 *
 * What it would fetch:
 *   - Build / pipeline run status (passed/failed/skipped)
 *   - Test status aggregated to the pipeline level
 *   - Build duration
 *   - Failed stages / step-level outcomes for blocking analysis
 *
 * Real-world source systems:
 *   - Azure Pipelines
 *   - GitHub Actions
 *   - Jenkins
 *   - CircleCI
 *   - Customer-specific CI/CD platform
 *
 * Join keys:
 *   - commit SHA
 *   - PR id
 *   - repo
 *   - branch
 *   - pipeline run id
 *
 * Credentials required to enable in production:
 *   - CI/CD API token or service account
 *   - Pipeline read permissions
 *   - Network egress from the dashboard runtime to the CI control plane
 *
 * Likely API/export mechanism:
 *   - REST or GraphQL pulls scheduled per repository
 *   - Optional: webhook subscription for fresh build outcomes
 *
 * Once implemented, raw responses should be passed through
 * `normalizeCiCd` so PR-level records gain a consistent `ciStatus` and
 * developer-week aggregates gain a consistent `ciFailureRate`.
 */
export class CiCdProvider implements DataProvider {
  constructor(
    private readonly _config: {
      vendor: "azure-pipelines" | "github-actions" | "jenkins" | "circleci" | "other";
      apiToken: string;
    },
  ) {}

  async getDeveloperWeeklyMetrics(): Promise<DeveloperWeeklyMetric[]> {
    throw new Error("CI/CD provider only contributes outcome signals; not directly per-developer.");
  }

  async getPullRequestMetrics(): Promise<PullRequestMetric[]> {
    throw new Error(
      "CiCdProvider is a stub. See file header for the planned integration surface.",
    );
  }

  async getDataSources(): Promise<DataSourceDefinition[]> {
    throw new Error("Data source definitions are static metadata. See `lib/sourceMap.ts`.");
  }

  async getIdentityMap(): Promise<IdentityMapRecord[]> {
    throw new Error("Identity mapping is owned by IAM + DevOps configuration.");
  }
}
