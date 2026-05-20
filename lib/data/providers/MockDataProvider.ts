import type { DataProvider } from "@/lib/data/providers/DataProvider";
import type {
  DataSourceDefinition,
  DeveloperWeeklyMetric,
  IdentityMapRecord,
  PullRequestMetric,
} from "@/lib/data/types";
import { mockDeveloperWeeklyMetrics } from "@/lib/data/mock/developerWeeklyMetrics";
import { mockPullRequestMetrics } from "@/lib/data/mock/pullRequestMetrics";
import { mockDataSources } from "@/lib/data/mock/dataSourceDefinitions";
import { mockIdentityMap } from "@/lib/data/mock/identityMap";

/**
 * MockDataProvider
 * -----------------------------------------------------------------------
 * The only `DataProvider` implementation in use today. Returns static
 * seed data shaped to the normalized app types so the rest of the app
 * never has to know it isn't real.
 *
 * Replacing this with real integrations does NOT require changes in the
 * UI — `getDashboardData()` selects the provider, and real provider
 * outputs flow through `lib/data/normalize/*` to produce the same
 * normalized records.
 */
export class MockDataProvider implements DataProvider {
  async getDeveloperWeeklyMetrics(): Promise<DeveloperWeeklyMetric[]> {
    return mockDeveloperWeeklyMetrics;
  }

  async getPullRequestMetrics(): Promise<PullRequestMetric[]> {
    return mockPullRequestMetrics;
  }

  async getDataSources(): Promise<DataSourceDefinition[]> {
    return mockDataSources;
  }

  async getIdentityMap(): Promise<IdentityMapRecord[]> {
    return mockIdentityMap;
  }
}
