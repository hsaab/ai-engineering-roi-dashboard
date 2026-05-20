"use client";

import { useMemo } from "react";
import { ExternalLink } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BucketBadge } from "@/components/BucketBadge";
import { TrendChart } from "@/components/TrendChart";
import {
  formatNumber,
  formatPercent,
  formatShortDate,
  formatUsd,
} from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import type { DeveloperWeeklyMetric, PullRequestMetric, SourceRef } from "@/lib/data/types";

interface DeveloperDetailPanelProps {
  developerId: string;
  developerWeeklyMetrics: DeveloperWeeklyMetric[];
  pullRequestMetrics: PullRequestMetric[];
  /** Optional narrative override (e.g. for Avery/Blake/Jordan storyline). */
  narrative?: string;
}

/**
 * DeveloperDetailPanel — drill-down detail surfaced when an executive
 * clicks a developer in the Developer ROI table.
 *
 * Renders:
 *   - Spend, quality, AI lines, and PR-merge trends across 8 weeks
 *   - Top recurring issues based on PR-level signals
 *   - Bucket rationale + recommended action
 *   - Source lineage summary so executives know where each metric came from
 */
export function DeveloperDetailPanel({
  developerId,
  developerWeeklyMetrics,
  pullRequestMetrics,
  narrative,
}: DeveloperDetailPanelProps) {
  const devRows = useMemo(
    () => developerWeeklyMetrics.filter((row) => row.developerId === developerId),
    [developerId, developerWeeklyMetrics],
  );

  const devPrs = useMemo(
    () => pullRequestMetrics.filter((pr) => pr.developerId === developerId),
    [developerId, pullRequestMetrics],
  );

  if (devRows.length === 0) {
    return null;
  }

  const sorted = [...devRows].sort((a, b) => a.weekStart.localeCompare(b.weekStart));
  const latest = sorted[sorted.length - 1];
  const trendData = sorted.map((row) => ({
    weekStart: formatShortDate(row.weekStart),
    spend: row.cursorSpendUsd,
    qualityScore: row.qualityScore,
    aiAssistedCommittedLines: row.aiAssistedCommittedLines,
    prsMerged: row.prsMerged,
  }));

  const recurringIssues = computeRecurringIssues(devPrs);
  const aggregateSourceRefs = dedupeSourceRefs(devRows.flatMap((r) => r.sourceRefs));

  return (
    <Card className="border-sky-200 bg-sky-50/30">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-lg">{latest.developerName}</CardTitle>
            <CardDescription>
              {latest.team} · {latest.developerEmail}
            </CardDescription>
          </div>
          <BucketBadge bucket={latest.roiBucket} />
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Spend trend
            </p>
            <TrendChart
              data={trendData}
              xKey="weekStart"
              valueKind="usd"
              series={[{ dataKey: "spend", label: "Spend (USD)", color: "#0f172a" }]}
              height={170}
            />
          </div>
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Quality score trend
            </p>
            <TrendChart
              data={trendData}
              xKey="weekStart"
              valueKind="score"
              series={[{ dataKey: "qualityScore", label: "Quality score", color: "#16a34a" }]}
              height={170}
            />
          </div>
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              AI-assisted committed lines
            </p>
            <TrendChart
              data={trendData}
              xKey="weekStart"
              valueKind="number"
              series={[{ dataKey: "aiAssistedCommittedLines", label: "AI lines", color: "#0ea5e9" }]}
              height={170}
            />
          </div>
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              PRs merged
            </p>
            <TrendChart
              data={trendData}
              xKey="weekStart"
              valueKind="score"
              series={[{ dataKey: "prsMerged", label: "PRs merged", color: "#6366f1" }]}
              height={170}
            />
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Top recurring issues
            </p>
            {recurringIssues.length === 0 ? (
              <p className="text-sm text-foreground/80">
                No notable recurring quality issues in the current window.
              </p>
            ) : (
              <ul className="list-disc space-y-1 pl-5 text-sm text-foreground/90">
                {recurringIssues.map((issue) => (
                  <li key={issue}>{issue}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Why this ROI bucket
            </p>
            <p className="text-sm text-foreground/90 leading-relaxed">
              {narrative ?? buildAutoNarrative(sorted)}
            </p>
            <p className="text-xs text-foreground/70 mt-2">
              Window: avg quality {Math.round(avg(sorted.map((r) => r.qualityScore)))}, total spend{" "}
              {formatUsd(sum(sorted.map((r) => r.cursorSpendUsd)))}, merged PRs{" "}
              {sum(sorted.map((r) => r.prsMerged))}.
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Recommended next action
            </p>
            <p className="text-sm text-foreground/90 leading-relaxed">{latest.recommendedAction}</p>
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Source lineage summary
          </p>
          <p className="mb-2 text-xs text-muted-foreground">
            Each chip links to the API endpoint that produces this metric in production.
          </p>
          <div className="flex flex-wrap gap-2">
            {aggregateSourceRefs.map((ref) => {
              const chipBody = (
                <>
                  <span className="font-medium">{ref.sourceSystem}</span>
                  <span className="mx-1 text-muted-foreground">·</span>
                  <span className="font-mono text-[11px]">{ref.sourceField}</span>
                </>
              );
              if (ref.apiDocsUrl) {
                return (
                  <a
                    key={`${ref.sourceSystem}-${ref.sourceField}`}
                    href={ref.apiDocsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center gap-1 rounded-full border border-border bg-white px-2 py-0.5 text-[11px] text-foreground transition-colors hover:border-sky-400 hover:bg-sky-50 hover:text-sky-900"
                  >
                    {chipBody}
                    <ExternalLink className="h-3 w-3 opacity-60 group-hover:opacity-100" aria-hidden />
                  </a>
                );
              }
              return (
                <Badge key={`${ref.sourceSystem}-${ref.sourceField}`} variant="muted">
                  {chipBody}
                </Badge>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function dedupeSourceRefs(refs: SourceRef[]): SourceRef[] {
  const seen = new Map<string, SourceRef>();
  for (const ref of refs) {
    const key = `${ref.sourceSystem}::${ref.sourceField}`;
    if (!seen.has(key)) seen.set(key, ref);
  }
  return Array.from(seen.values());
}

function computeRecurringIssues(prs: PullRequestMetric[]): string[] {
  if (prs.length === 0) return [];
  const issues: string[] = [];
  const ciFailures = prs.filter((p) => p.ciStatus === "failed").length;
  const securityFlags = prs.filter(
    (p) => p.securityScanStatus === "warnings" || p.securityScanStatus === "blocked",
  ).length;
  const reworkPrs = prs.filter((p) => p.reworkRequired).length;
  const highSeverityPrs = prs.filter((p) => p.bugbotHighFindings >= 2).length;
  const closedNotMerged = prs.filter((p) => p.status === "closed").length;
  const largeAi = prs.filter((p) => p.aiAssistedLines >= 500).length;

  if (ciFailures >= 2) issues.push(`${ciFailures} PRs with CI failure`);
  if (securityFlags >= 2) issues.push(`${securityFlags} PRs with security scan warnings or blocks`);
  if (reworkPrs >= 2) issues.push(`${reworkPrs} PRs required substantive rework`);
  if (highSeverityPrs >= 1)
    issues.push(`${highSeverityPrs} PRs with ≥2 high-severity Bugbot findings`);
  if (closedNotMerged >= 2) issues.push(`${closedNotMerged} large PRs closed without merging`);
  if (largeAi >= 3) issues.push(`${largeAi} PRs with ≥500 AI-assisted lines (consider smaller PRs)`);
  return issues;
}

function buildAutoNarrative(rows: DeveloperWeeklyMetric[]): string {
  if (rows.length === 0) return "";
  const latest = rows[rows.length - 1];
  const totalSpend = sum(rows.map((r) => r.cursorSpendUsd));
  const avgQuality = avg(rows.map((r) => r.qualityScore));
  const mergedPrs = sum(rows.map((r) => r.prsMerged));
  const survival = avg(rows.map((r) => r.aiCodeSurvivalRate));

  if (latest.roiBucket === "AI power user producing value") {
    return `Spend of ${formatUsd(totalSpend)} is translating into ${mergedPrs} merged PRs at an average quality score of ${Math.round(avgQuality)} with ${formatPercent(survival, 0)} AI code survival. Recommend keeping enabled and documenting workflow as a team best-practice example.`;
  }
  if (latest.roiBucket === "Expensive churn") {
    return `Spend of ${formatUsd(totalSpend)} is producing only ${mergedPrs} merged PRs at quality score ${Math.round(avgQuality)}. Large AI-assisted PRs show elevated automated review findings and CI failure rate. Recommend temporary premium model cap, required plan mode, and automated PR review until the trend improves.`;
  }
  if (latest.roiBucket === "Investigate") {
    return `AI-assisted line output is high but ${formatPercent(survival, 0)} of that code is not landing in merged PRs. Only ${mergedPrs} PRs merged across ${formatUsd(totalSpend)} of spend — review prompt workflow, repo / scope patterns, and rules to identify the root cause.`;
  }
  if (latest.roiBucket === "Coach") {
    return `Usage is meaningful (${formatNumber(sum(rows.map((r) => r.agentRuns)))} agent runs across the window) but quality is inconsistent at average score ${Math.round(avgQuality)}. Coachable rather than restrict-worthy: smaller PRs, plan mode, and a review checklist will likely close the gap.`;
  }
  if (latest.roiBucket === "Low adoption / monitor") {
    return `Spend of ${formatUsd(totalSpend)} with only ${mergedPrs} merged PRs reflects limited adoption. Recommend onboarding and enablement before drawing spend conclusions.`;
  }
  return `Efficient, productive usage: ${mergedPrs} merged PRs at quality score ${Math.round(avgQuality)} for only ${formatUsd(totalSpend)}. Recommend sharing workflow as a best-practice example.`;
}

function sum(values: number[]): number {
  return values.reduce((acc, v) => acc + v, 0);
}

function avg(values: number[]): number {
  if (values.length === 0) return 0;
  return sum(values) / values.length;
}
