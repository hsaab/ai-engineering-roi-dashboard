import type { PullRequestMetric } from "@/lib/data/types";

/**
 * normalizeCiCd — placeholder for production CI/CD normalization.
 * -----------------------------------------------------------------------
 * Raw inputs (when implemented):
 *   - rawPipelineRuns: pipeline run / build records from whichever CI/CD
 *     system the customer uses (Azure Pipelines, GitHub Actions, etc.),
 *     including status, duration, failed stages, and test summaries.
 *
 * Normalized fields populated (per PR):
 *   - ciStatus (passed | failed | skipped | pending)
 *   - Contributes to dev-week ciFailureRate after PR-level aggregation
 *
 * Join keys required:
 *   - commit SHA (pipeline run -> PR head commit)
 *   - PR id + repo (when PR-triggered pipelines are used)
 *   - pipeline run id (for follow-on log inspection)
 *
 * Assumptions / caveats:
 *   - Some pipelines run on commits, not PRs. Production normalization
 *     should pick the pipeline run that gates merge (typically the most
 *     recent run on the PR head SHA).
 *   - "Failed" may include skipped/cancelled runs in some systems and
 *     needs to be filtered before counting.
 *   - CI vendor may differ per repo or per team; mapping requires repo
 *     -> pipeline catalog discovery.
 */
export function normalizeCiCd(
  rawPipelineRuns: unknown,
): Partial<PullRequestMetric>[] {
  throw new Error(
    "normalizeCiCd is a stub. See file header for the planned normalization contract.",
  );
}
