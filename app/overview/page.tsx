import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { KpiCard } from "@/components/KpiCard";
import { PageHeader } from "@/components/PageHeader";
import { TrendChart } from "@/components/TrendChart";
import { SpendQualityScatter } from "@/components/SpendQualityScatter";
import { getDashboardData } from "@/lib/data/getDashboardData";
import {
  formatNumber,
  formatPercent,
  formatShortDate,
  formatUsd,
} from "@/lib/utils";
import { summarizeDeveloper } from "@/lib/metrics";
import { COLORS, FALLBACK_TEAM_COLOR, TEAM_COLOR } from "@/lib/colors";
import { Badge } from "@/components/ui/badge";

/**
 * Executive Overview page — the headline answer to the four executive
 * questions:
 *   1. Are we getting value from AI coding spend?
 *   2. Which teams/developers convert spend into production-quality code?
 *   3. Where is spend creating churn, risk, or experimentation?
 *   4. What action should leadership take?
 */
export default async function ExecutiveOverviewPage() {
  const data = await getDashboardData();

  const summary = data.executiveSummary;

  // Per-week aggregate across all teams for the "Spend vs Quality" trend.
  const weeklyAggregate = aggregateWeekly(data.developerWeeklyMetrics);

  // Spend / merged-PRs by team — used by the two side-by-side bar-style trends.
  const teamWeeklySpendByTeam = pivotTeamWeekly(data.teamWeeklyMetrics, "totalSpendUsd");
  const teamWeeklyMergedByTeam = pivotTeamWeekly(data.teamWeeklyMetrics, "prsMerged");

  // Per-developer scatter rollup with sensible quadrant dividers.
  const devSummaries = aggregateByDeveloper(data.developerWeeklyMetrics);
  const scatterPoints = devSummaries.map((d) => ({
    developerName: d.developerName,
    team: d.team,
    cursorSpendUsd: d.totalSpendUsd,
    qualityScore: d.qualityScore,
    aiAssistedLines: d.aiAssistedCommittedLines,
    roiBucket: d.roiBucket,
  }));
  const spendDivider = median(scatterPoints.map((p) => p.cursorSpendUsd));
  const qualityDivider = median(scatterPoints.map((p) => p.qualityScore));

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Executive Overview"
        title="AI Engineering ROI"
        description={
          <span>
            {summary.windowLabel} · 8-week rolling view of how AI coding spend is converting into
            merged, production-quality engineering output across {Array.from(new Set(data.developerWeeklyMetrics.map(r => r.team))).length} teams and {devSummaries.length} developers.
          </span>
        }
      />

      <section>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Headline metrics
          </h2>
          <Badge variant="muted">Prototype: seeded data</Badge>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3">
          <KpiCard
            label="Total AI Spend"
            value={formatUsd(summary.totalSpendUsd)}
            helper={`Across ${devSummaries.length} developers and ${Array.from(new Set(data.developerWeeklyMetrics.map(r => r.team))).length} teams`}
            footnote="Source: Cursor (mock)"
            tone="neutral"
          />
          <KpiCard
            label="Spend at Risk"
            value={formatUsd(summary.spendAtRiskUsd)}
            helper={`${formatPercent(summary.spendAtRiskUsd / Math.max(summary.totalSpendUsd, 1), 0)} of total spend`}
            footnote="Developers in Expensive Churn or Investigate"
            tone="negative"
          />
          <KpiCard
            label="Estimated Savings Opportunity"
            value={formatUsd(summary.estimatedSavingsOpportunityUsd)}
            helper="30% conservative recovery on Expensive Churn spend"
            footnote="Source: derived"
            tone="positive"
          />
          <KpiCard
            label="Merged PRs Influenced by AI"
            value={formatNumber(summary.prsMergedInfluencedByAi)}
            helper={`Out of ${formatNumber(data.developerWeeklyMetrics.reduce((acc, r) => acc + r.prsMerged, 0))} total merged PRs`}
            footnote="Sources: Cursor (AI lines) + Azure DevOps (merges)"
            tone="info"
          />
          <KpiCard
            label="AI-Assisted Committed Lines"
            value={formatNumber(summary.aiAssistedCommittedLines)}
            helper="Cumulative across window"
            footnote="Source: Cursor AI Code Tracking"
            tone="info"
          />
          <KpiCard
            label="Average Quality Score"
            value={Math.round(summary.averageQualityScore).toString()}
            helper="0 – 100, configurable formula"
            footnote="Sources: Cursor (Bugbot) + CI + scanner + release"
            tone="positive"
          />
          <KpiCard
            label="AI Code Survival Rate"
            value={formatPercent(summary.aiCodeSurvivalRate, 0)}
            helper="Share of AI-assisted lines reaching merged PRs"
            footnote="Sources: Cursor (AI lines) + Azure DevOps (merges)"
            tone="positive"
          />
          <KpiCard
            label="Power Users"
            value={summary.powerUserCount.toString()}
            helper="High spend, high merge rate, high quality"
            footnote="Studied for best-practice replication"
            tone="positive"
          />
          <KpiCard
            label="Cost / Risk Hotspots"
            value={summary.hotspotCount.toString()}
            helper="Expensive Churn or Investigate buckets"
            footnote="Targets for coaching, controls, or investigation"
            tone="warning"
          />
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Spend vs Quality over time</CardTitle>
            <CardDescription>
              Weekly aggregate Cursor spend vs average Quality Score across all teams. A widening
              gap means spend is growing faster than the quality of merged output.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <TrendChart
              data={weeklyAggregate}
              xKey="weekStartLabel"
              valueKind="number"
              series={[
                { dataKey: "spend", label: "Cursor spend (USD)", color: COLORS.primary, valueKind: "usd" },
                { dataKey: "qualityScore", label: "Avg Quality Score", color: COLORS.positive, valueKind: "score" },
              ]}
            />
            <p className="mt-2 text-xs text-muted-foreground">
              Spend axis in USD. Quality Score is 0–100. See Raw Data &amp; Calculations for the
              formula.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Spend vs Quality scatter</CardTitle>
            <CardDescription>
              Each bubble is one developer. Bubble size shows AI-assisted committed lines. Quadrant
              guides are drawn at the spend and quality medians.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <SpendQualityScatter
              points={scatterPoints}
              spendDivider={spendDivider}
              qualityDivider={qualityDivider}
            />
            <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] text-muted-foreground">
              <div className="rounded-md border border-dashed border-border p-2">
                <span className="font-semibold text-foreground">High spend / High quality</span>:
                scale best practices.
              </div>
              <div className="rounded-md border border-dashed border-border p-2">
                <span className="font-semibold text-foreground">Low spend / High quality</span>:
                efficient operators.
              </div>
              <div className="rounded-md border border-dashed border-border p-2">
                <span className="font-semibold text-foreground">High spend / Low quality</span>:
                cost/risk hotspots.
              </div>
              <div className="rounded-md border border-dashed border-border p-2">
                <span className="font-semibold text-foreground">Low spend / Low quality</span>:
                enablement opportunity.
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Spend by team</CardTitle>
            <CardDescription>
              Weekly Cursor spend per team. Use this to see where AI investment is concentrated.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <TrendChart
              data={teamWeeklySpendByTeam.data}
              xKey="weekStartLabel"
              valueKind="usd"
              series={teamWeeklySpendByTeam.teams.map((team) => ({
                dataKey: team,
                label: team,
                color: TEAM_COLOR[team] ?? FALLBACK_TEAM_COLOR,
              }))}
            />
            <p className="mt-2 text-xs text-muted-foreground">
              Source: Cursor (mock spend per developer summed by team).
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Merged PRs by team</CardTitle>
            <CardDescription>
              Weekly merged PRs per team. Read alongside the spend chart to spot teams converting
              spend into shipped output vs teams accumulating spend without merged output.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <TrendChart
              data={teamWeeklyMergedByTeam.data}
              xKey="weekStartLabel"
              valueKind="score"
              series={teamWeeklyMergedByTeam.teams.map((team) => ({
                dataKey: team,
                label: team,
                color: TEAM_COLOR[team] ?? FALLBACK_TEAM_COLOR,
              }))}
            />
            <p className="mt-2 text-xs text-muted-foreground">
              Source: Azure DevOps (mock PR records summed by team).
            </p>
          </CardContent>
        </Card>
      </section>

      <section>
        <Card>
          <CardHeader>
            <CardTitle>Executive readout</CardTitle>
            <CardDescription>
              Auto-generated insights based on the current window. In production, these would be
              recomputed each refresh and could be wired into the customer&apos;s reporting system.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-2 pl-5 text-sm text-foreground/90 leading-relaxed">
              {summary.insights.map((insight) => (
                <li key={insight}>{insight}</li>
              ))}
            </ul>
            <p className="mt-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              <strong>Prototype mode:</strong> seeded data. In production, Cursor metrics would be
              joined with Azure DevOps, CI/CD, security, and release data.
            </p>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

/* -- helpers ----------------------------------------------------------- */

function aggregateWeekly(rows: ReturnType<typeof identityWeekly>) {
  type Row = ReturnType<typeof identityWeekly>[number];
  const byWeek = new Map<string, Row[]>();
  for (const row of rows) {
    const list = byWeek.get(row.weekStart);
    if (list) list.push(row);
    else byWeek.set(row.weekStart, [row]);
  }
  return Array.from(byWeek.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([weekStart, weekRows]) => {
      const spend = weekRows.reduce((acc, r) => acc + r.cursorSpendUsd, 0);
      const avgQuality =
        weekRows.reduce((acc, r) => acc + r.qualityScore, 0) / weekRows.length;
      return {
        weekStart,
        weekStartLabel: formatShortDate(weekStart),
        spend,
        qualityScore: Math.round(avgQuality),
      };
    });
}

function identityWeekly(rows: Awaited<ReturnType<typeof getDashboardData>>["developerWeeklyMetrics"]) {
  return rows;
}

function pivotTeamWeekly(
  teamRows: Awaited<ReturnType<typeof getDashboardData>>["teamWeeklyMetrics"],
  metric: "totalSpendUsd" | "prsMerged",
) {
  const teams = Array.from(new Set(teamRows.map((r) => r.team))).sort();
  const byWeek = new Map<string, Record<string, number | string>>();
  for (const row of teamRows) {
    const existing = byWeek.get(row.weekStart);
    if (existing) {
      existing[row.team] = row[metric];
    } else {
      byWeek.set(row.weekStart, {
        weekStart: row.weekStart,
        weekStartLabel: formatShortDate(row.weekStart),
        [row.team]: row[metric],
      });
    }
  }
  const data = Array.from(byWeek.values()).sort((a, b) =>
    String(a.weekStart).localeCompare(String(b.weekStart)),
  );
  // Ensure every team appears on every week (Recharts requires it).
  for (const row of data) {
    for (const team of teams) {
      if (!(team in row)) row[team] = 0;
    }
  }
  return { data, teams };
}

function aggregateByDeveloper(
  rows: Awaited<ReturnType<typeof getDashboardData>>["developerWeeklyMetrics"],
) {
  const byDev = new Map<string, typeof rows>();
  for (const row of rows) {
    const list = byDev.get(row.developerId);
    if (list) list.push(row);
    else byDev.set(row.developerId, [row]);
  }
  return Array.from(byDev.values()).map((r) => summarizeDeveloper(r));
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1] + sorted[mid]) / 2;
  }
  return sorted[mid];
}
