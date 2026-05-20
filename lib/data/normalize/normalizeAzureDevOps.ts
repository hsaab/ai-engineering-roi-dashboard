import type { PullRequestMetric } from "@/lib/data/types";

/**
 * normalizeAzureDevOps — placeholder for production Azure DevOps normalization.
 * -----------------------------------------------------------------------
 * Raw inputs (when implemented):
 *   - rawPullRequests: PR records from Azure DevOps REST APIs, including
 *     PR metadata, reviewers, threads, status, branch, and linked work
 *     items / commits.
 *
 * Normalized fields populated:
 *   - prId / externalPrUrl / title
 *   - developerId / developerName / developerEmail (via identity map)
 *   - team (via developer -> team mapping)
 *   - repo / targetBranch / commitShas
 *   - createdAt / mergedAt / status
 *   - reviewerComments / reworkRequired (heuristic from thread activity)
 *
 * Join keys required:
 *   - PR id + repo (canonical PR identity)
 *   - commit SHA (link to Cursor AI-attribution and CI runs)
 *   - Azure DevOps identity descriptor -> Cursor user email (identity map)
 *   - work item id (Boards / Jira linkage if displayed in the future)
 *
 * Assumptions / caveats:
 *   - Reviewer-comment counts may include automated comments. Production
 *     normalization should filter bot accounts before counting.
 *   - "Rework required" is inferred from follow-up commits or re-review
 *     events; this is a heuristic and should be tuned with the customer.
 *   - Identity mapping is the most error-prone step: Cursor identity
 *     (email) and Azure DevOps identity (descriptor) typically differ.
 */
export function normalizeAzureDevOps(
  rawPullRequests: unknown,
): PullRequestMetric[] {
  throw new Error(
    "normalizeAzureDevOps is a stub. See file header for the planned normalization contract.",
  );
}
