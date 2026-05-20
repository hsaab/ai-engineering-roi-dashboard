import type { DeveloperWeeklyMetric } from "@/lib/data/types";

/**
 * normalizeCursor — placeholder for the production Cursor normalization layer.
 * -----------------------------------------------------------------------
 * Raw inputs (when implemented):
 *   - rawCursorUsage: per-user-per-period rows from the Cursor Admin /
 *     Analytics APIs covering spend, agent runs, model usage, context
 *     usage, and Bugbot findings if enabled.
 *   - rawAiCodeTracking: commit-level AI-attribution rows from the
 *     Cursor AI Code Tracking API.
 *
 * Normalized fields populated:
 *   - cursorSpendUsd
 *   - agentRuns
 *   - premiumModelUsagePct
 *   - avgContextUsagePct
 *   - aiAssistedCommittedLines
 *   - totalCommittedLines (when commit metadata includes total lines)
 *   - bugbotCriticalFindings / bugbotHighFindings / bugbotMediumFindings
 *     / bugbotLowFindings (when Bugbot is enabled)
 *
 * Join keys required to merge with DevOps data:
 *   - developer email (cursor user -> Azure DevOps identity descriptor)
 *   - commit SHA + repo (AI-attribution -> PR / pipeline)
 *   - week start (time alignment with developer-week rollups)
 *
 * Assumptions / caveats:
 *   - Cursor's per-user identity is the email used in the Cursor account.
 *     This may differ from the customer's Git commit author email, so an
 *     identity map (see `mockIdentityMap`) is required at runtime.
 *   - Context-usage metrics may not be available on every plan and may
 *     have different granularity than spend / agent-run metrics.
 *   - AI-attribution is line-level; PR-level aggregation requires
 *     summing across commits then joining via the SCM.
 */
export function normalizeCursor(
  rawCursorUsage: unknown,
  rawAiCodeTracking: unknown,
): Partial<DeveloperWeeklyMetric>[] {
  throw new Error(
    "normalizeCursor is a stub. See file header for the planned normalization contract.",
  );
}
