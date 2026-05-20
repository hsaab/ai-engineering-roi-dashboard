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
 * In production this provider would pull security scan findings from
 * whatever scanner(s) the customer runs in their pipeline. It is
 * intentionally unimplemented; the file exists to document the
 * integration surface.
 *
 * What it would fetch:
 *   - SAST findings (static analysis)
 *   - Dependency findings (SCA / SBOM)
 *   - Container findings (image scans)
 *   - Severity classifications + policy verdicts
 *   - Scan status (clean / warnings / blocked / not scanned)
 *
 * Real-world source systems (one or more, may vary by repo):
 *   - JFrog Xray
 *   - Snyk
 *   - SonarQube
 *   - Checkmarx
 *   - Veracode
 *   - Customer-managed security pipeline
 *
 * Join keys:
 *   - commit SHA
 *   - repo
 *   - PR id
 *   - build id
 *   - artifact id
 *
 * Credentials required to enable in production:
 *   - Scanner API token or export access
 *   - Project / repo scan read permissions
 *
 * Likely API/export mechanism:
 *   - REST API pulls per scanner with per-project scope
 *   - Optional: export to data lake if the customer centralizes scans
 *
 * Once implemented, raw responses should be passed through
 * `normalizeSecurity` so the dashboard sees a uniform
 * `securityScanStatus` per PR and `securityScanFailures` per dev-week.
 */
export class SecurityScannerProvider implements DataProvider {
  constructor(
    private readonly _config: {
      vendor: "jfrog" | "snyk" | "sonarqube" | "checkmarx" | "veracode" | "other";
      apiToken: string;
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
