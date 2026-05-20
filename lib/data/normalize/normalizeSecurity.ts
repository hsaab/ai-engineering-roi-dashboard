import type { PullRequestMetric } from "@/lib/data/types";

/**
 * normalizeSecurity — placeholder for security scanner normalization.
 * -----------------------------------------------------------------------
 * Canonical input shape — Snyk REST API `GET /rest/orgs/{org_id}/issues`
 * (version `2024-10-15`). Each `data[]` entry carries:
 *   - `attributes.effective_severity_level`  (critical | high | medium | low)
 *   - `attributes.status`                    (open | resolved | ignored)
 *   - `attributes.type`                      (package_vulnerability | code | iac | container | license)
 *   - `relationships.scan_item.data.id`      → Snyk project_id
 * Project metadata (`GET /rest/orgs/{org_id}/projects`) resolves
 * `project_id → target.url (repo) + target_reference (branch)`. The PR
 * is then resolved by joining `(repo, branch)` to the Azure DevOps
 * pull-request record.
 *
 * Other vendors (JFrog, SonarQube, Checkmarx, Veracode) and Cursor
 * Security Agents (Beta, Cloud Agents API) may produce alternate input
 * shapes; the normalize layer is responsible for collapsing them all
 * into the same per-PR `securityScanStatus`.
 *
 * Normalized fields populated (per PR):
 *   - securityScanStatus (clean | warnings | blocked | not_scanned)
 *   - Contributes to dev-week securityScanFailures after aggregation
 *
 * Severity mapping (Snyk → tri-state):
 *   - any open issue with severity `critical`            → "blocked"
 *   - any open issue with severity `high`                → "blocked" if
 *     customer policy is fail-on-high, else "warnings"
 *   - only `medium` / `low`                              → "warnings"
 *   - 0 open issues on a project that has been tested    → "clean"
 *   - project never tested in this org                   → "not_scanned"
 *
 * Join keys required:
 *   - snyk org_id + project_id
 *   - target.url (repo) + target_reference (branch)
 *   - commit SHA
 *   - PR id
 *   - build id (when CI runs the scanner mid-pipeline)
 *   - artifact id (for container/image findings)
 *
 * Assumptions / caveats:
 *   - Policy thresholds vary by customer — the fail-on-high vs
 *     fail-on-critical-only decision lives here, not in the UI.
 *   - A single PR may have multiple scan results (SCA + Code + IaC +
 *     container). Normalization must take the worst severity across
 *     all scan types for the PR's commit/branch.
 *   - "not_scanned" is a legitimate status — repos may be onboarded
 *     incrementally and we shouldn't penalize PRs in unscanned repos.
 *   - Suppressed / ignored issues (`status === "ignored"`) are excluded
 *     from severity calculation but counted separately for audit.
 */
export function normalizeSecurity(
  rawFindings: unknown,
): Partial<PullRequestMetric>[] {
  throw new Error(
    "normalizeSecurity is a stub. See file header for the planned normalization contract.",
  );
}
