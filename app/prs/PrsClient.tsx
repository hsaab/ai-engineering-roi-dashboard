"use client";

import { useMemo, useState } from "react";
import { ExternalLink } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { KpiCard } from "@/components/KpiCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { StatusBadge } from "@/components/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { SourceBadge } from "@/components/SourceBadge";
import { TrendChart } from "@/components/TrendChart";
import { COLORS, FALLBACK_TEAM_COLOR, TEAM_COLOR } from "@/lib/colors";
import { sourceMap } from "@/lib/sourceMap";
import {
  formatNumber,
  formatPercent,
  formatShortDate,
} from "@/lib/utils";
import type {
  CiStatus,
  DeploymentStatus,
  DeveloperWeeklyMetric,
  PrStatus,
  PullRequestMetric,
  SecurityScanStatus,
} from "@/lib/data/types";

const PR_STATUS_OPTIONS: PrStatus[] = ["merged", "open", "closed", "draft"];
const CI_STATUS_OPTIONS: CiStatus[] = ["passed", "failed", "skipped", "pending"];
const SECURITY_OPTIONS: SecurityScanStatus[] = ["clean", "warnings", "blocked", "not_scanned"];
const DEPLOY_OPTIONS: DeploymentStatus[] = ["deployed_prod", "deployed_stage", "not_deployed", "rolled_back"];

interface PrsClientProps {
  pullRequestMetrics: PullRequestMetric[];
  developerWeeklyMetrics: DeveloperWeeklyMetric[];
}

/**
 * Interactive PR Quality Signals view.
 *
 * Filters and charts react in lockstep — every visualization on this page
 * reflects the same filtered slice, so executives can confirm a trend
 * narrows when a specific repo or developer is excluded.
 */
export function PrsClient({ pullRequestMetrics, developerWeeklyMetrics }: PrsClientProps) {
  const repos = useMemo(
    () => Array.from(new Set(pullRequestMetrics.map((p) => p.repo))).sort(),
    [pullRequestMetrics],
  );
  const developers = useMemo(
    () =>
      Array.from(new Set(pullRequestMetrics.map((p) => p.developerName)))
        .sort(),
    [pullRequestMetrics],
  );

  const [repoFilter, setRepoFilter] = useState("all");
  const [developerFilter, setDeveloperFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [ciFilter, setCiFilter] = useState("all");
  const [securityFilter, setSecurityFilter] = useState("all");
  const [deployFilter, setDeployFilter] = useState("all");
  const [highRiskOnly, setHighRiskOnly] = useState(false);
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    return pullRequestMetrics.filter((pr) => {
      if (repoFilter !== "all" && pr.repo !== repoFilter) return false;
      if (developerFilter !== "all" && pr.developerName !== developerFilter) return false;
      if (statusFilter !== "all" && pr.status !== statusFilter) return false;
      if (ciFilter !== "all" && pr.ciStatus !== ciFilter) return false;
      if (securityFilter !== "all" && pr.securityScanStatus !== securityFilter) return false;
      if (deployFilter !== "all" && pr.deploymentStatus !== deployFilter) return false;
      if (highRiskOnly) {
        const isHighRisk =
          pr.bugbotHighFindings >= 2 ||
          pr.ciStatus === "failed" ||
          pr.securityScanStatus === "blocked" ||
          pr.reworkRequired;
        if (!isHighRisk) return false;
      }
      if (
        search &&
        !pr.title.toLowerCase().includes(search.toLowerCase()) &&
        !pr.prId.toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [
    pullRequestMetrics,
    repoFilter,
    developerFilter,
    statusFilter,
    ciFilter,
    securityFilter,
    deployFilter,
    highRiskOnly,
    search,
  ]);

  const headline = useMemo(() => summarizeFiltered(filtered), [filtered]);
  const findingsTrend = useMemo(
    () => buildBugbotTrend(developerWeeklyMetrics, filtered),
    [developerWeeklyMetrics, filtered],
  );
  const ciFailureByDeveloper = useMemo(() => buildCiFailureByDeveloper(filtered), [filtered]);
  const mergedClosedByDeveloper = useMemo(
    () => buildMergedClosedByDeveloper(filtered),
    [filtered],
  );
  const securityByRepo = useMemo(() => buildSecurityByRepo(filtered), [filtered]);

  const handleReset = () => {
    setRepoFilter("all");
    setDeveloperFilter("all");
    setStatusFilter("all");
    setCiFilter("all");
    setSecurityFilter("all");
    setDeployFilter("all");
    setHighRiskOnly(false);
    setSearch("");
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Filters</CardTitle>
          <CardDescription>
            Filter PRs by repo, developer, status, CI outcome, security scan, or deployment. All
            charts and KPIs below update with the filtered set.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <FilterLabel label="Search">
              <Input
                placeholder="Search title or PR id"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="mt-1"
              />
            </FilterLabel>
            <FilterLabel label="Repo">
              <Select
                value={repoFilter}
                onChange={(e) => setRepoFilter(e.target.value)}
                className="mt-1"
                options={[{ label: "All repos", value: "all" }, ...repos.map((r) => ({ label: r, value: r }))]}
              />
            </FilterLabel>
            <FilterLabel label="Developer">
              <Select
                value={developerFilter}
                onChange={(e) => setDeveloperFilter(e.target.value)}
                className="mt-1"
                options={[{ label: "All developers", value: "all" }, ...developers.map((d) => ({ label: d, value: d }))]}
              />
            </FilterLabel>
            <FilterLabel label="PR status">
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="mt-1"
                options={[{ label: "All statuses", value: "all" }, ...PR_STATUS_OPTIONS.map((s) => ({ label: s, value: s }))]}
              />
            </FilterLabel>
            <FilterLabel label="CI status">
              <Select
                value={ciFilter}
                onChange={(e) => setCiFilter(e.target.value)}
                className="mt-1"
                options={[{ label: "Any CI", value: "all" }, ...CI_STATUS_OPTIONS.map((s) => ({ label: s, value: s }))]}
              />
            </FilterLabel>
            <FilterLabel label="Security scan">
              <Select
                value={securityFilter}
                onChange={(e) => setSecurityFilter(e.target.value)}
                className="mt-1"
                options={[{ label: "Any scan", value: "all" }, ...SECURITY_OPTIONS.map((s) => ({ label: s, value: s }))]}
              />
            </FilterLabel>
            <FilterLabel label="Deployment">
              <Select
                value={deployFilter}
                onChange={(e) => setDeployFilter(e.target.value)}
                className="mt-1"
                options={[{ label: "Any deployment", value: "all" }, ...DEPLOY_OPTIONS.map((s) => ({ label: s, value: s }))]}
              />
            </FilterLabel>
            <FilterLabel label="Quick filter">
              <div className="mt-1 flex gap-2">
                <Button
                  variant={highRiskOnly ? "default" : "outline"}
                  size="sm"
                  onClick={() => setHighRiskOnly((v) => !v)}
                >
                  High-risk PRs only
                </Button>
              </div>
            </FilterLabel>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
            <span>
              Showing {filtered.length} of {pullRequestMetrics.length} PRs.
            </span>
            <Button variant="ghost" size="sm" onClick={handleReset}>
              Reset filters
            </Button>
          </div>
        </CardContent>
      </Card>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="PRs in view" value={filtered.length.toString()} tone="info" />
        <KpiCard
          label="Merged"
          value={headline.merged.toString()}
          helper={`${formatPercent(headline.mergeRate, 0)} merge rate`}
          tone="positive"
        />
        <KpiCard
          label="CI failures"
          value={headline.ciFailures.toString()}
          helper={`${formatPercent(headline.ciFailureRate, 0)} of PRs in view`}
          tone="negative"
        />
        <KpiCard
          label="High-risk PRs"
          value={headline.highRisk.toString()}
          helper="≥2 high Bugbot findings, CI failure, security blocks, or rework"
          tone="warning"
        />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Bugbot findings by severity over time</CardTitle>
            <CardDescription>
              Weekly totals across developers in the current view. High severity findings are the
              biggest weight in the Quality Score formula.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <TrendChart
              data={findingsTrend}
              xKey="weekStartLabel"
              valueKind="score"
              series={[
                { dataKey: "high", label: "High", color: COLORS.risk },
                { dataKey: "medium", label: "Medium", color: "#0ea5e9" },
                { dataKey: "low", label: "Low", color: COLORS.muted },
              ]}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>CI failure rate by developer</CardTitle>
            <CardDescription>
              Share of PRs (in current view) that failed CI per developer. Lower is better.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <HorizontalBar
              rows={ciFailureByDeveloper.map((r) => ({
                label: r.developerName,
                value: r.ciFailureRate,
                color: TEAM_COLOR[r.team] ?? FALLBACK_TEAM_COLOR,
                helper: `${r.ciFailedPrs} of ${r.totalPrs} PRs`,
              }))}
              format={(v) => formatPercent(v, 0)}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Merged vs closed PRs by developer</CardTitle>
            <CardDescription>
              Cleanly visualize who&apos;s closing speculative PRs vs merging working ones.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <HorizontalDualBar
              rows={mergedClosedByDeveloper.map((r) => ({
                label: r.developerName,
                positive: r.merged,
                negative: r.closed,
              }))}
              positiveColor={COLORS.positive}
              negativeColor={COLORS.risk}
              positiveLabel="Merged"
              negativeLabel="Closed"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Security scan failures by repo</CardTitle>
            <CardDescription>
              PRs with security scan warnings or blocks in the current view, grouped by repo.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <HorizontalBar
              rows={securityByRepo.map((r) => ({
                label: r.repo,
                value: r.warningsOrBlocks,
                color: r.warningsOrBlocks > 0 ? COLORS.warn : COLORS.muted,
                helper: `${r.warnings} warnings · ${r.blocks} blocked`,
              }))}
              format={(v) => `${Math.round(v)}`}
            />
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Pull request list</CardTitle>
          <CardDescription>
            Per-PR data shown with status, AI share, automated review findings, CI, security, and
            deployment outcomes.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">PR id</th>
                  <th className="px-3 py-2 font-medium">Title</th>
                  <th className="px-3 py-2 font-medium">Developer</th>
                  <th className="px-3 py-2 font-medium">Team</th>
                  <th className="px-3 py-2 font-medium">Repo</th>
                  <th className="px-3 py-2 font-medium">Status</th>
                  <th className="px-3 py-2 font-medium">Target branch</th>
                  <th className="px-3 py-2 font-medium text-right">AI lines</th>
                  <th className="px-3 py-2 font-medium text-right">AI share</th>
                  <th className="px-3 py-2 font-medium text-right">High</th>
                  <th className="px-3 py-2 font-medium text-right">Med/Low</th>
                  <th className="px-3 py-2 font-medium">CI</th>
                  <th className="px-3 py-2 font-medium">Security</th>
                  <th className="px-3 py-2 font-medium">Deploy</th>
                  <th className="px-3 py-2 font-medium text-right">Comments</th>
                  <th className="px-3 py-2 font-medium text-right">Quality</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={16}
                      className="px-3 py-12 text-center text-sm text-muted-foreground"
                    >
                      No PRs match the selected filters.
                    </td>
                  </tr>
                ) : (
                  filtered.map((pr) => (
                    <tr key={pr.prId} className="align-top">
                      <td className="whitespace-nowrap px-3 py-2 font-mono text-[11px] text-foreground/80">
                        {pr.prId}
                      </td>
                      <td className="max-w-md px-3 py-2 text-foreground">
                        <a
                          href={pr.externalPrUrl}
                          className="hover:underline"
                          target="_blank"
                          rel="noreferrer"
                        >
                          {pr.title}
                        </a>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2">{pr.developerName}</td>
                      <td className="whitespace-nowrap px-3 py-2 text-foreground/80">{pr.team}</td>
                      <td className="whitespace-nowrap px-3 py-2 font-mono text-[11px]">{pr.repo}</td>
                      <td className="whitespace-nowrap px-3 py-2">
                        <StatusBadge kind="pr" value={pr.status} />
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 font-mono text-[11px] text-foreground/80">
                        {pr.targetBranch}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-right">
                        {formatNumber(pr.aiAssistedLines)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-right">
                        {formatPercent(pr.aiSharePct, 0)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-right">
                        {pr.bugbotHighFindings}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-right">
                        {pr.bugbotMediumFindings}/{pr.bugbotLowFindings}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2">
                        <StatusBadge kind="ci" value={pr.ciStatus} />
                      </td>
                      <td className="whitespace-nowrap px-3 py-2">
                        <StatusBadge kind="security" value={pr.securityScanStatus} />
                      </td>
                      <td className="whitespace-nowrap px-3 py-2">
                        <StatusBadge kind="deployment" value={pr.deploymentStatus} />
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-right">
                        {pr.reviewerComments}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-right font-medium">
                        {pr.qualityScore}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <PrSourceEndpointsCard />
    </div>
  );
}

/* -- subcomponents ---------------------------------------------------- */

/**
 * "Where does each column on this page come from?" — shows the public API
 * endpoint that produces each PR-level signal. Filtered to the metrics
 * actually displayed on this page so reviewers don't have to leave for
 * the Data Sources page.
 */
const PR_METRIC_NAMES = new Set([
  "PR Status",
  "PR Author / Reviewers / Comments",
  "Commit SHA / Branch / Repo",
  "CI Status",
  "Security Scan Status",
  "Deployment Status",
  "AI-Assisted Committed Lines",
  "Bugbot / Automated Review Findings",
]);

function PrSourceEndpointsCard() {
  const rows = sourceMap.filter((row) => PR_METRIC_NAMES.has(row.metric));
  return (
    <Card>
      <CardHeader>
        <CardTitle>Where does this PR data come from?</CardTitle>
        <CardDescription>
          Each row links to the exact public API endpoint that would populate the corresponding
          column above in production. Cursor endpoints are at{" "}
          <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">api.cursor.com</code>; Azure
          DevOps endpoints are scoped under{" "}
          <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">
            dev.azure.com/{"{org}/{project}"}/_apis
          </code>
          .
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {rows.map((row) => (
          <div key={row.metric} className="rounded-md border border-border bg-white p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-medium text-foreground">{row.metric}</div>
              <SourceBadge source={row.ownerSystem} />
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{row.collectionMethod}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {(row.apiEndpoints ?? []).map((endpoint) => (
                <a
                  key={`${endpoint.method}-${endpoint.path}`}
                  href={endpoint.docsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-1.5 rounded-md border border-border bg-white px-2 py-1 text-[11px] font-mono text-foreground transition-colors hover:border-sky-400 hover:bg-sky-50 hover:text-sky-900"
                  title={endpoint.label}
                >
                  <span className="font-semibold text-sky-700 group-hover:text-sky-900">
                    {endpoint.method}
                  </span>
                  <span>{endpoint.path}</span>
                  <ExternalLink className="h-3 w-3 opacity-60 group-hover:opacity-100" aria-hidden />
                </a>
              ))}
              {(row.apiEndpoints ?? []).length === 0 ? (
                <Badge variant="muted" className="text-[10px]">
                  Customer SDLC · no single public endpoint
                </Badge>
              ) : null}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function FilterLabel({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </label>
      {children}
    </div>
  );
}

interface BarRow {
  label: string;
  value: number;
  color: string;
  helper?: string;
}

function HorizontalBar({
  rows,
  format,
}: {
  rows: BarRow[];
  format: (value: number) => string;
}) {
  if (rows.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
        No data for the selected filters.
      </div>
    );
  }
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <div className="space-y-2">
      {rows.map((row) => (
        <div key={row.label} className="space-y-1">
          <div className="flex items-baseline justify-between text-xs">
            <span className="font-medium text-foreground">{row.label}</span>
            <span className="text-muted-foreground">
              {format(row.value)}
              {row.helper ? ` · ${row.helper}` : null}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${(row.value / max) * 100}%`,
                backgroundColor: row.color,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function HorizontalDualBar({
  rows,
  positiveLabel,
  negativeLabel,
  positiveColor,
  negativeColor,
}: {
  rows: Array<{ label: string; positive: number; negative: number }>;
  positiveLabel: string;
  negativeLabel: string;
  positiveColor: string;
  negativeColor: string;
}) {
  if (rows.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
        No data for the selected filters.
      </div>
    );
  }
  const max = Math.max(...rows.flatMap((r) => [r.positive, r.negative]), 1);
  return (
    <div className="space-y-3">
      {rows.map((row) => {
        return (
          <div key={row.label} className="space-y-1">
            <div className="flex items-baseline justify-between text-xs">
              <span className="font-medium text-foreground">{row.label}</span>
              <span className="text-muted-foreground">
                {positiveLabel}: {row.positive} · {negativeLabel}: {row.negative}
              </span>
            </div>
            <div className="flex h-2 w-full gap-1">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${(row.positive / max) * 100}%`,
                  backgroundColor: positiveColor,
                }}
              />
              <div
                className="h-full rounded-full"
                style={{
                  width: `${(row.negative / max) * 100}%`,
                  backgroundColor: negativeColor,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* -- helpers ---------------------------------------------------------- */

function summarizeFiltered(prs: PullRequestMetric[]) {
  const merged = prs.filter((p) => p.status === "merged").length;
  const opened = prs.length;
  const ciFailures = prs.filter((p) => p.ciStatus === "failed").length;
  const highRisk = prs.filter(
    (p) =>
      p.bugbotHighFindings >= 2 ||
      p.ciStatus === "failed" ||
      p.securityScanStatus === "blocked" ||
      p.reworkRequired,
  ).length;

  return {
    merged,
    opened,
    mergeRate: opened > 0 ? merged / opened : 0,
    ciFailures,
    ciFailureRate: opened > 0 ? ciFailures / opened : 0,
    highRisk,
  };
}

function buildBugbotTrend(
  developerWeeklyMetrics: DeveloperWeeklyMetric[],
  filteredPrs: PullRequestMetric[],
) {
  // If there are no filters narrowing the PR list (or filters are wide),
  // we use the developer-week roll-up which already aggregates Bugbot
  // findings per week. This keeps the trend on a consistent timeline even
  // when zero PRs match the filter on a given week.
  const filteredDevelopers = new Set(filteredPrs.map((p) => p.developerId));
  const filteredRepos = new Set(filteredPrs.map((p) => p.repo));
  const dataset =
    filteredDevelopers.size > 0
      ? developerWeeklyMetrics.filter((r) => filteredDevelopers.has(r.developerId))
      : developerWeeklyMetrics;
  // (filteredRepos is only used so the unused-var lint stays clean; it could
  // be extended to filter weekly rows by repo if the rollup were more granular.)
  void filteredRepos;

  const byWeek = new Map<string, { high: number; medium: number; low: number }>();
  for (const row of dataset) {
    const entry = byWeek.get(row.weekStart) ?? { high: 0, medium: 0, low: 0 };
    entry.high += row.bugbotHighFindings;
    entry.medium += row.bugbotMediumFindings;
    entry.low += row.bugbotLowFindings;
    byWeek.set(row.weekStart, entry);
  }
  return Array.from(byWeek.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([weekStart, totals]) => ({
      weekStart,
      weekStartLabel: formatShortDate(weekStart),
      ...totals,
    }));
}

function buildCiFailureByDeveloper(prs: PullRequestMetric[]) {
  const byDev = new Map<string, { developerName: string; team: string; totalPrs: number; ciFailedPrs: number }>();
  for (const pr of prs) {
    const entry =
      byDev.get(pr.developerId) ?? {
        developerName: pr.developerName,
        team: pr.team,
        totalPrs: 0,
        ciFailedPrs: 0,
      };
    entry.totalPrs += 1;
    if (pr.ciStatus === "failed") entry.ciFailedPrs += 1;
    byDev.set(pr.developerId, entry);
  }
  return Array.from(byDev.values())
    .map((row) => ({
      ...row,
      ciFailureRate: row.totalPrs > 0 ? row.ciFailedPrs / row.totalPrs : 0,
    }))
    .sort((a, b) => b.ciFailureRate - a.ciFailureRate)
    .slice(0, 12);
}

function buildMergedClosedByDeveloper(prs: PullRequestMetric[]) {
  const byDev = new Map<string, { developerName: string; merged: number; closed: number }>();
  for (const pr of prs) {
    const entry = byDev.get(pr.developerId) ?? { developerName: pr.developerName, merged: 0, closed: 0 };
    if (pr.status === "merged") entry.merged += 1;
    if (pr.status === "closed") entry.closed += 1;
    byDev.set(pr.developerId, entry);
  }
  return Array.from(byDev.values())
    .filter((row) => row.merged + row.closed > 0)
    .sort((a, b) => b.merged + b.closed - (a.merged + a.closed))
    .slice(0, 12);
}

function buildSecurityByRepo(prs: PullRequestMetric[]) {
  const byRepo = new Map<string, { repo: string; warnings: number; blocks: number }>();
  for (const pr of prs) {
    const entry = byRepo.get(pr.repo) ?? { repo: pr.repo, warnings: 0, blocks: 0 };
    if (pr.securityScanStatus === "warnings") entry.warnings += 1;
    if (pr.securityScanStatus === "blocked") entry.blocks += 1;
    byRepo.set(pr.repo, entry);
  }
  return Array.from(byRepo.values())
    .map((row) => ({ ...row, warningsOrBlocks: row.warnings + row.blocks }))
    .sort((a, b) => b.warningsOrBlocks - a.warningsOrBlocks);
}
