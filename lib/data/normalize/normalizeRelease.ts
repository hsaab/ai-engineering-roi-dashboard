import type { PullRequestMetric } from "@/lib/data/types";

/**
 * normalizeRelease — placeholder for release / deployment normalization.
 * -----------------------------------------------------------------------
 * Raw inputs (when implemented):
 *   - rawDeployments: deployment / release records from the customer's
 *     release tooling (Azure Pipelines Releases, Harness, Spinnaker,
 *     ServiceNow, etc.).
 *
 * Normalized fields populated (per PR):
 *   - deploymentStatus (deployed_prod | deployed_stage | not_deployed |
 *     rolled_back)
 *   - Contributes to dev-week productionDeployments after aggregation
 *
 * Join keys required:
 *   - commit SHA + repo
 *   - PR id
 *   - release id (per-environment release)
 *   - service name (when release tooling targets services rather than repos)
 *   - deployment timestamp (for incident-linkage later)
 *
 * Assumptions / caveats:
 *   - Mapping a service -> repo -> PR depends on consistent ownership
 *     metadata (e.g. ServiceNow CMDB, an internal service catalog).
 *   - A single PR can correspond to multiple deployments (canary,
 *     full rollout); normalization should pick the latest production
 *     deployment as the canonical status.
 *   - Rollback attribution is heuristic — production rollbacks may need
 *     joining with incident management data to identify the offending PR.
 */
export function normalizeRelease(
  rawDeployments: unknown,
): Partial<PullRequestMetric>[] {
  throw new Error(
    "normalizeRelease is a stub. See file header for the planned normalization contract.",
  );
}
