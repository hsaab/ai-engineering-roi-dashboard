import type {
  DataSourceDefinition,
  DeveloperWeeklyMetric,
  IdentityMapRecord,
  PullRequestMetric,
} from "@/lib/data/types";

/**
 * DataProvider contract
 * -----------------------------------------------------------------------
 * The dashboard UI never calls a real API directly. Instead, all data is
 * fetched through a `DataProvider` implementation. This keeps the UI free
 * of knowledge about Cursor APIs, Azure DevOps, CI/CD, security scanners,
 * release tooling, or any future system.
 *
 * Today:
 *   MockDataProvider — returns static seed data shaped to the normalized
 *   types in `lib/data/types.ts`.
 *
 * Later:
 *   `getDashboardData` will compose multiple providers (CursorProvider,
 *   AzureDevOpsProvider, CiCdProvider, SecurityScannerProvider,
 *   ReleaseProvider) and run their outputs through the `normalize/*`
 *   layer to produce the same normalized records.
 */
export interface DataProvider {
  /** Per-developer-per-week normalized rows for the dashboard. */
  getDeveloperWeeklyMetrics(): Promise<DeveloperWeeklyMetric[]>;
  /** PR-level normalized rows used on the PR Quality Signals page. */
  getPullRequestMetrics(): Promise<PullRequestMetric[]>;
  /** Lineage table consumed by the Data Sources page. */
  getDataSources(): Promise<DataSourceDefinition[]>;
  /** Identity mapping rows shown on the Data Sources page. */
  getIdentityMap(): Promise<IdentityMapRecord[]>;
}
