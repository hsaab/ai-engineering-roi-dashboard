import type { PullRequestMetric } from "@/lib/data/types";

/**
 * normalizeSecurity — placeholder for security scanner normalization.
 * -----------------------------------------------------------------------
 * Raw inputs (when implemented):
 *   - rawFindings: findings from the customer's security scanner(s)
 *     (JFrog, Snyk, SonarQube, Checkmarx, Veracode, etc.), each with
 *     severity, category, and links back to build/commit/artifact.
 *
 * Normalized fields populated (per PR):
 *   - securityScanStatus (clean | warnings | blocked | not_scanned)
 *   - Contributes to dev-week securityScanFailures after aggregation
 *
 * Join keys required:
 *   - commit SHA + repo
 *   - PR id
 *   - build id (when CI runs the scanner mid-pipeline)
 *   - artifact id (for container/image findings)
 *
 * Assumptions / caveats:
 *   - Policy violations may be classified differently across scanners.
 *     A consistent severity map should be agreed with the customer.
 *   - Some scanners batch findings; a single PR may have multiple scan
 *     results (SAST + SCA + container). Normalization must aggregate
 *     the worst severity into a single PR-level status.
 *   - "not_scanned" is a legitimate status — repos may be onboarded
 *     incrementally and we shouldn't penalize PRs in unscanned repos.
 */
export function normalizeSecurity(
  rawFindings: unknown,
): Partial<PullRequestMetric>[] {
  throw new Error(
    "normalizeSecurity is a stub. See file header for the planned normalization contract.",
  );
}
