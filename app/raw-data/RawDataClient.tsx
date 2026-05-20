"use client";

import { useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RawDataTable, type RawColumn } from "@/components/RawDataTable";
import { Select } from "@/components/ui/select";
import { calculateQualityScore, summarizeDeveloper } from "@/lib/metrics";
import {
  formatNumber,
  formatPercent,
  formatUsd,
  formatUsdPrecise,
} from "@/lib/utils";
import type {
  DeveloperWeeklyMetric,
  PullRequestMetric,
} from "@/lib/data/types";

interface RawDataClientProps {
  developerWeeklyMetrics: DeveloperWeeklyMetric[];
  pullRequestMetrics: PullRequestMetric[];
}

/**
 * Interactive worked-example + raw-table view.
 *
 * The worked example reads from a selected developer's aggregated window
 * so executives can verify the per-row Quality Score against the formula
 * shown on the same page. PR walkthrough does the same for a chosen PR.
 */
export function RawDataClient({
  developerWeeklyMetrics,
  pullRequestMetrics,
}: RawDataClientProps) {
  const developers = useMemo(() => aggregateDevelopers(developerWeeklyMetrics), [
    developerWeeklyMetrics,
  ]);

  const [selectedDeveloperId, setSelectedDeveloperId] = useState<string>(
    developers[0]?.developerId ?? "",
  );
  const [selectedPrId, setSelectedPrId] = useState<string>(
    pullRequestMetrics[0]?.prId ?? "",
  );

  const selectedDev = developers.find((d) => d.developerId === selectedDeveloperId);
  const selectedPr = pullRequestMetrics.find((p) => p.prId === selectedPrId);

  const developerWeeklyColumns = useMemo(
    () => buildDeveloperWeeklyColumns(),
    [],
  );
  const prColumns = useMemo(() => buildPrColumns(), []);

  const developerBreakdown = useMemo(() => {
    if (!selectedDev) return null;
    return calculateQualityScore({
      bugbotCriticalFindings: selectedDev.bugbotCriticalFindings,
      bugbotHighFindings: selectedDev.bugbotHighFindings,
      bugbotMediumFindings: selectedDev.bugbotMediumFindings,
      bugbotLowFindings: selectedDev.bugbotLowFindings,
      ciFailureRate: selectedDev.ciFailureRate,
      reworkPrs: selectedDev.reworkPrs,
      securityScanFailures: selectedDev.securityScanFailures,
      reviewerCommentCount: selectedDev.reviewerCommentCount,
      productionDeployments: selectedDev.productionDeployments,
      mergeRate: selectedDev.mergeRate,
    });
  }, [selectedDev]);

  const prBreakdown = useMemo(() => {
    if (!selectedPr) return null;
    return calculateQualityScore({
      bugbotCriticalFindings: selectedPr.bugbotCriticalFindings,
      bugbotHighFindings: selectedPr.bugbotHighFindings,
      bugbotMediumFindings: selectedPr.bugbotMediumFindings,
      bugbotLowFindings: selectedPr.bugbotLowFindings,
      ciFailureRate: selectedPr.ciStatus === "failed" ? 1 : 0,
      reworkPrs: selectedPr.reworkRequired ? 1 : 0,
      securityScanFailures: selectedPr.securityScanStatus === "blocked" ? 1 : 0,
      reviewerCommentCount: selectedPr.reviewerComments,
      productionDeployments: selectedPr.deploymentStatus === "deployed_prod" ? 1 : 0,
      mergeRate: selectedPr.status === "merged" ? 1 : 0,
    });
  }, [selectedPr]);

  return (
    <div className="space-y-8">
      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Quality Score walkthrough — selected developer</CardTitle>
            <CardDescription>
              Pick a developer to see their aggregated inputs and the per-component breakdown
              that produces their Quality Score. The result here matches the row shown in the raw
              table.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Select
              value={selectedDeveloperId}
              onChange={(e) => setSelectedDeveloperId(e.target.value)}
              options={developers.map((d) => ({
                label: `${d.developerName} (${d.team})`,
                value: d.developerId,
              }))}
            />
            {selectedDev && developerBreakdown ? (
              <WorkedExample
                rows={[
                  { label: "Base score", value: developerBreakdown.base },
                  { label: "Critical findings penalty", value: -developerBreakdown.criticalPenalty, comment: `${selectedDev.bugbotCriticalFindings} × 20` },
                  { label: "High findings penalty", value: -developerBreakdown.highPenalty, comment: `${selectedDev.bugbotHighFindings} × 10` },
                  { label: "Medium findings penalty", value: -developerBreakdown.mediumPenalty, comment: `${selectedDev.bugbotMediumFindings} × 3` },
                  { label: "Low findings penalty", value: -developerBreakdown.lowPenalty, comment: `${selectedDev.bugbotLowFindings} × 1` },
                  { label: "CI failure penalty", value: -developerBreakdown.ciFailurePenalty, comment: `${formatPercent(selectedDev.ciFailureRate, 1)} × 25` },
                  { label: "Rework penalty", value: -developerBreakdown.reworkPenalty, comment: `${selectedDev.reworkPrs} × 5` },
                  { label: "Security scan penalty", value: -developerBreakdown.securityPenalty, comment: `${selectedDev.securityScanFailures} × 8` },
                  { label: "Review friction penalty", value: -developerBreakdown.reviewFrictionPenalty, comment: `min(10, ${selectedDev.reviewerCommentCount}/4)` },
                  { label: "Deployment bonus", value: developerBreakdown.deploymentBonus, comment: `min(9, 3 × ${selectedDev.productionDeployments})` },
                  { label: "Merge effectiveness bonus", value: developerBreakdown.mergeBonus, comment: `mergeRate ${formatPercent(selectedDev.mergeRate, 0)}` },
                ]}
                total={developerBreakdown.finalScore}
              />
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quality Score walkthrough — selected PR</CardTitle>
            <CardDescription>
              Walk through the Quality Score for a single PR. Useful for auditing a specific
              outcome (e.g. why a high-spend PR scored low).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Select
              value={selectedPrId}
              onChange={(e) => setSelectedPrId(e.target.value)}
              options={pullRequestMetrics.map((pr) => ({
                label: `${pr.prId} — ${pr.title.slice(0, 60)}`,
                value: pr.prId,
              }))}
            />
            {selectedPr && prBreakdown ? (
              <WorkedExample
                rows={[
                  { label: "Base score", value: prBreakdown.base },
                  { label: "Critical findings penalty", value: -prBreakdown.criticalPenalty, comment: `${selectedPr.bugbotCriticalFindings} × 20` },
                  { label: "High findings penalty", value: -prBreakdown.highPenalty, comment: `${selectedPr.bugbotHighFindings} × 10` },
                  { label: "Medium findings penalty", value: -prBreakdown.mediumPenalty, comment: `${selectedPr.bugbotMediumFindings} × 3` },
                  { label: "Low findings penalty", value: -prBreakdown.lowPenalty, comment: `${selectedPr.bugbotLowFindings} × 1` },
                  { label: "CI failure penalty", value: -prBreakdown.ciFailurePenalty, comment: `CI ${selectedPr.ciStatus}` },
                  { label: "Rework penalty", value: -prBreakdown.reworkPenalty, comment: selectedPr.reworkRequired ? "rework required" : "no rework" },
                  { label: "Security scan penalty", value: -prBreakdown.securityPenalty, comment: `scan ${selectedPr.securityScanStatus}` },
                  { label: "Review friction penalty", value: -prBreakdown.reviewFrictionPenalty, comment: `${selectedPr.reviewerComments} comments` },
                  { label: "Deployment bonus", value: prBreakdown.deploymentBonus, comment: `deploy ${selectedPr.deploymentStatus}` },
                  { label: "Merge effectiveness bonus", value: prBreakdown.mergeBonus, comment: selectedPr.status === "merged" ? "merged" : "not merged" },
                ]}
                total={prBreakdown.finalScore}
              />
            ) : null}
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Raw developer-weekly data</CardTitle>
          <CardDescription>
            One row per developer per week. Each column maps to a normalized field on
            `DeveloperWeeklyMetric`. Source columns show the originating system.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RawDataTable
            rows={developerWeeklyMetrics}
            columns={developerWeeklyColumns}
            csvFileName="developer-weekly-raw"
            title="Per-developer-week"
            description={`${developerWeeklyMetrics.length} rows in current window.`}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Raw PR-level data</CardTitle>
          <CardDescription>
            One row per pull request with AI attribution, automated review findings, CI, security,
            deployment, and computed Quality Score.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RawDataTable
            rows={pullRequestMetrics}
            columns={prColumns}
            csvFileName="pull-request-raw"
            title="Per-PR"
            description={`${pullRequestMetrics.length} rows in current window.`}
          />
        </CardContent>
      </Card>
    </div>
  );
}

interface WorkedRow {
  label: string;
  value: number;
  comment?: string;
}

function WorkedExample({ rows, total }: { rows: WorkedRow[]; total: number }) {
  return (
    <div className="overflow-hidden rounded-md border border-border">
      <table className="w-full text-xs">
        <tbody>
          {rows.map((row) => (
            <tr key={row.label} className="border-b border-border last:border-b-0">
              <td className="px-3 py-1.5 text-foreground/90">{row.label}</td>
              <td className="px-3 py-1.5 text-right font-mono text-foreground">
                {row.value > 0 ? `+ ${formatSigned(row.value)}` : formatSigned(row.value)}
              </td>
              <td className="px-3 py-1.5 text-muted-foreground">{row.comment ?? ""}</td>
            </tr>
          ))}
          <tr className="bg-slate-50 font-semibold">
            <td className="px-3 py-1.5">Final score (clamped 0–100)</td>
            <td className="px-3 py-1.5 text-right font-mono text-foreground">{total}</td>
            <td className="px-3 py-1.5"></td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function formatSigned(value: number): string {
  return Math.round(value * 100) / 100 + "";
}

/* -- column builders -------------------------------------------------- */

function buildDeveloperWeeklyColumns(): RawColumn<DeveloperWeeklyMetric>[] {
  return [
    { key: "weekStart", label: "Week start", render: (r) => r.weekStart },
    { key: "developerName", label: "Developer", render: (r) => r.developerName },
    { key: "team", label: "Team", render: (r) => r.team },
    { key: "cursorSpendUsd", label: "Spend (USD)", align: "right", render: (r) => formatUsd(r.cursorSpendUsd), csv: (r) => r.cursorSpendUsd.toFixed(2) },
    { key: "agentRuns", label: "Agent runs", align: "right", render: (r) => formatNumber(r.agentRuns) },
    { key: "premiumModelUsagePct", label: "Premium %", align: "right", render: (r) => formatPercent(r.premiumModelUsagePct, 0), csv: (r) => r.premiumModelUsagePct.toFixed(3) },
    { key: "avgContextUsagePct", label: "Context %", align: "right", render: (r) => formatPercent(r.avgContextUsagePct, 0), csv: (r) => r.avgContextUsagePct.toFixed(3) },
    { key: "prsOpened", label: "PRs opened", align: "right", render: (r) => `${r.prsOpened}` },
    { key: "prsMerged", label: "PRs merged", align: "right", render: (r) => `${r.prsMerged}` },
    { key: "mergeRate", label: "Merge rate", align: "right", render: (r) => formatPercent(r.mergeRate, 1), csv: (r) => r.mergeRate.toFixed(3) },
    { key: "aiAssistedCommittedLines", label: "AI lines", align: "right", render: (r) => formatNumber(r.aiAssistedCommittedLines) },
    { key: "totalCommittedLines", label: "Total lines", align: "right", render: (r) => formatNumber(r.totalCommittedLines) },
    { key: "aiCodeSurvivalRate", label: "AI survival", align: "right", render: (r) => formatPercent(r.aiCodeSurvivalRate, 1), csv: (r) => r.aiCodeSurvivalRate.toFixed(3) },
    { key: "bugbotCriticalFindings", label: "Crit", align: "right", render: (r) => `${r.bugbotCriticalFindings}` },
    { key: "bugbotHighFindings", label: "High", align: "right", render: (r) => `${r.bugbotHighFindings}` },
    { key: "bugbotMediumFindings", label: "Med", align: "right", render: (r) => `${r.bugbotMediumFindings}` },
    { key: "bugbotLowFindings", label: "Low", align: "right", render: (r) => `${r.bugbotLowFindings}` },
    { key: "ciFailureRate", label: "CI fail", align: "right", render: (r) => formatPercent(r.ciFailureRate, 1), csv: (r) => r.ciFailureRate.toFixed(3) },
    { key: "reworkPrs", label: "Rework PRs", align: "right", render: (r) => `${r.reworkPrs}` },
    { key: "productionDeployments", label: "Prod deploys", align: "right", render: (r) => `${r.productionDeployments}` },
    { key: "securityScanFailures", label: "Sec fails", align: "right", render: (r) => `${r.securityScanFailures}` },
    { key: "reviewerCommentCount", label: "Comments", align: "right", render: (r) => `${r.reviewerCommentCount}` },
    { key: "avgPrCycleTimeHours", label: "Cycle hrs", align: "right", render: (r) => `${r.avgPrCycleTimeHours}` },
    { key: "qualityScore", label: "Quality", align: "right", render: (r) => `${Math.round(r.qualityScore)}` },
    { key: "spendPerMergedPr", label: "Spend / merged", align: "right", render: (r) => formatUsdPrecise(r.spendPerMergedPr), csv: (r) => r.spendPerMergedPr.toFixed(2) },
    { key: "roiBucket", label: "ROI bucket", render: (r) => r.roiBucket },
    { key: "recommendedAction", label: "Recommendation", render: (r) => r.recommendedAction },
    // Source columns — each is fixed text for the mock provider.
    { key: "cursorSpendUsdSource", label: "Spend source", render: () => "Cursor Admin API (mock)" },
    { key: "agentRunsSource", label: "Agent runs source", render: () => "Cursor Analytics API (mock)" },
    { key: "premiumModelUsageSource", label: "Premium model source", render: () => "Cursor Analytics API (mock)" },
    { key: "contextUsageSource", label: "Context source", render: () => "Cursor usage signals (mock)" },
    { key: "aiCommittedLinesSource", label: "AI lines source", render: () => "Cursor AI Code Tracking API (mock)" },
    { key: "prMetricsSource", label: "PR metrics source", render: () => "Azure DevOps Repos (mock)" },
    { key: "ciMetricsSource", label: "CI source", render: () => "Azure Pipelines / customer CI (mock)" },
    { key: "securityMetricsSource", label: "Security source", render: () => "Customer security scanner (mock)" },
    { key: "deploymentMetricsSource", label: "Deployment source", render: () => "Release tooling (mock)" },
  ];
}

function buildPrColumns(): RawColumn<PullRequestMetric>[] {
  return [
    { key: "prId", label: "PR id", render: (r) => r.prId },
    { key: "title", label: "Title", render: (r) => r.title },
    { key: "developerName", label: "Developer", render: (r) => r.developerName },
    { key: "team", label: "Team", render: (r) => r.team },
    { key: "repo", label: "Repo", render: (r) => r.repo },
    { key: "createdAt", label: "Created", render: (r) => r.createdAt },
    { key: "mergedAt", label: "Merged", render: (r) => r.mergedAt ?? "" },
    { key: "status", label: "Status", render: (r) => r.status },
    { key: "targetBranch", label: "Target branch", render: (r) => r.targetBranch },
    { key: "commitShas", label: "Commit SHAs", render: (r) => r.commitShas.join(" | "), csv: (r) => r.commitShas.join("|") },
    { key: "aiAssistedLines", label: "AI lines", align: "right", render: (r) => formatNumber(r.aiAssistedLines) },
    { key: "totalChangedLines", label: "Total lines", align: "right", render: (r) => formatNumber(r.totalChangedLines) },
    { key: "aiSharePct", label: "AI share", align: "right", render: (r) => formatPercent(r.aiSharePct, 1), csv: (r) => r.aiSharePct.toFixed(3) },
    { key: "bugbotCriticalFindings", label: "Crit", align: "right", render: (r) => `${r.bugbotCriticalFindings}` },
    { key: "bugbotHighFindings", label: "High", align: "right", render: (r) => `${r.bugbotHighFindings}` },
    { key: "bugbotMediumFindings", label: "Med", align: "right", render: (r) => `${r.bugbotMediumFindings}` },
    { key: "bugbotLowFindings", label: "Low", align: "right", render: (r) => `${r.bugbotLowFindings}` },
    { key: "ciStatus", label: "CI", render: (r) => r.ciStatus },
    { key: "securityScanStatus", label: "Security", render: (r) => r.securityScanStatus },
    { key: "deploymentStatus", label: "Deploy", render: (r) => r.deploymentStatus },
    { key: "reviewerComments", label: "Comments", align: "right", render: (r) => `${r.reviewerComments}` },
    { key: "reworkRequired", label: "Rework", render: (r) => (r.reworkRequired ? "yes" : "no") },
    { key: "qualityScore", label: "Quality", align: "right", render: (r) => `${r.qualityScore}` },
    { key: "sourceSystem", label: "Source systems", render: (r) => r.sourceRefs.map((s) => s.sourceSystem).join(" | ") },
    { key: "sourceRefs", label: "Source refs", render: (r) => r.sourceRefs.map((s) => `${s.sourceSystem}:${s.sourceField}`).join(" | ") },
  ];
}

function aggregateDevelopers(rows: DeveloperWeeklyMetric[]) {
  const byDev = new Map<string, DeveloperWeeklyMetric[]>();
  for (const row of rows) {
    const list = byDev.get(row.developerId);
    if (list) list.push(row);
    else byDev.set(row.developerId, [row]);
  }
  return Array.from(byDev.values()).map((devRows) => summarizeDeveloper(devRows));
}
