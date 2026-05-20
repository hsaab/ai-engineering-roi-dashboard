import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { KpiCard } from "@/components/KpiCard";
import { PageHeader } from "@/components/PageHeader";
import { TrendChart } from "@/components/TrendChart";
import { getDashboardData } from "@/lib/data/getDashboardData";
import {
  formatNumber,
  formatPercent,
  formatShortDate,
  formatUsd,
} from "@/lib/utils";
import { COLORS, FALLBACK_TEAM_COLOR, TEAM_COLOR } from "@/lib/colors";
import type { TeamWeeklyMetric } from "@/lib/data/types";

/**
 * Team Trends page — same window as Executive Overview but broken down by team.
 *
 * The four executive questions get repeated at the team level:
 *   - Which team is converting AI spend into shipped output?
 *   - Which team's spend is at risk?
 *   - Which team has the strongest AI Code Survival?
 *   - What's the recommended team-level action?
 */
export default async function TeamTrendsPage() {
  const data = await getDashboardData();
  const teamWeekly = data.teamWeeklyMetrics;

  const teams = Array.from(new Set(teamWeekly.map((r) => r.team))).sort();
  const teamSummaries = teams.map((team) => summarizeTeam(team, teamWeekly));

  // Headline numbers across all teams.
  const totalSpend = teamSummaries.reduce((acc, t) => acc + t.totalSpend, 0);
  const totalAtRisk = teamSummaries.reduce((acc, t) => acc + t.spendAtRisk, 0);
  const totalMerged = teamSummaries.reduce((acc, t) => acc + t.prsMerged, 0);
  const avgSurvival =
    teamSummaries.reduce((acc, t) => acc + t.aiCodeSurvivalRate, 0) /
    Math.max(teamSummaries.length, 1);

  const spendByTeam = pivotTeamWeekly(teamWeekly, "totalSpendUsd");
  const qualityByTeam = pivotTeamWeekly(teamWeekly, "avgQualityScore");
  const spendPerMergedPrByTeam = pivotTeamWeekly(teamWeekly, "spendPerMergedPr");
  const survivalByTeam = pivotTeamWeekly(teamWeekly, "aiCodeSurvivalRate");
  const spendAtRiskByTeam = pivotTeamWeekly(teamWeekly, "spendAtRiskUsd");

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Team Trends"
        title="Team-level AI ROI"
        description={
          <span>
            Per-team rollup of Cursor spend, merged PRs, quality, AI code survival, and at-risk
            spend. Use this page to identify which teams are converting AI investment into shipped
            output and which need coaching or controls.
          </span>
        }
      />

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Across all teams
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard
            label="Total Spend"
            value={formatUsd(totalSpend)}
            helper={`${teams.length} teams in scope`}
            tone="neutral"
          />
          <KpiCard
            label="Spend at Risk"
            value={formatUsd(totalAtRisk)}
            helper={`${formatPercent(totalAtRisk / Math.max(totalSpend, 1), 0)} of total`}
            tone="negative"
          />
          <KpiCard
            label="Total PRs Merged"
            value={formatNumber(totalMerged)}
            helper="Sum of all team weekly merges"
            tone="info"
          />
          <KpiCard
            label="Avg AI Code Survival"
            value={formatPercent(avgSurvival, 0)}
            helper="Across teams"
            tone="positive"
          />
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Spend by team</CardTitle>
            <CardDescription>Weekly Cursor spend per team across the 8-week window.</CardDescription>
          </CardHeader>
          <CardContent>
            <TrendChart
              data={spendByTeam.data}
              xKey="weekStartLabel"
              valueKind="usd"
              series={spendByTeam.teams.map((team) => ({
                dataKey: team,
                label: team,
                color: TEAM_COLOR[team] ?? FALLBACK_TEAM_COLOR,
              }))}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Avg Quality Score by team</CardTitle>
            <CardDescription>
              0–100 configurable formula. See the Raw Data &amp; Calculations page for the score
              definition.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <TrendChart
              data={qualityByTeam.data}
              xKey="weekStartLabel"
              valueKind="score"
              series={qualityByTeam.teams.map((team) => ({
                dataKey: team,
                label: team,
                color: TEAM_COLOR[team] ?? FALLBACK_TEAM_COLOR,
              }))}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Spend per Merged PR by team</CardTitle>
            <CardDescription>
              Lower is better. High values indicate spend that isn&apos;t producing merged
              throughput.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <TrendChart
              data={spendPerMergedPrByTeam.data}
              xKey="weekStartLabel"
              valueKind="usdPrecise"
              series={spendPerMergedPrByTeam.teams.map((team) => ({
                dataKey: team,
                label: team,
                color: TEAM_COLOR[team] ?? FALLBACK_TEAM_COLOR,
              }))}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>AI Code Survival Rate by team</CardTitle>
            <CardDescription>
              Share of AI-assisted lines reaching merged PRs. Higher means the team&apos;s AI work
              is actually shipping.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <TrendChart
              data={survivalByTeam.data}
              xKey="weekStartLabel"
              valueKind="percent"
              series={survivalByTeam.teams.map((team) => ({
                dataKey: team,
                label: team,
                color: TEAM_COLOR[team] ?? FALLBACK_TEAM_COLOR,
              }))}
            />
          </CardContent>
        </Card>
      </section>

      <section>
        <Card>
          <CardHeader>
            <CardTitle>At-risk spend by team</CardTitle>
            <CardDescription>
              Cursor spend belonging to developers in the Expensive Churn or Investigate buckets,
              rolled up per team per week.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <TrendChart
              data={spendAtRiskByTeam.data}
              xKey="weekStartLabel"
              valueKind="usd"
              series={spendAtRiskByTeam.teams.map((team) => ({
                dataKey: team,
                label: team,
                color: TEAM_COLOR[team] ?? COLORS.risk,
              }))}
              variant="area"
            />
          </CardContent>
        </Card>
      </section>

      <section>
        <Card>
          <CardHeader>
            <CardTitle>Team summary table</CardTitle>
            <CardDescription>
              Window totals per team with a recommended team-level action.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 font-medium">Team</th>
                    <th className="px-3 py-2 font-medium text-right">Total spend</th>
                    <th className="px-3 py-2 font-medium text-right">Spend at risk</th>
                    <th className="px-3 py-2 font-medium text-right">Avg quality</th>
                    <th className="px-3 py-2 font-medium text-right">PRs opened</th>
                    <th className="px-3 py-2 font-medium text-right">PRs merged</th>
                    <th className="px-3 py-2 font-medium text-right">Merge rate</th>
                    <th className="px-3 py-2 font-medium text-right">AI lines</th>
                    <th className="px-3 py-2 font-medium text-right">AI survival</th>
                    <th className="px-3 py-2 font-medium text-right">Security failures</th>
                    <th className="px-3 py-2 font-medium">Recommended action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {teamSummaries.map((team) => (
                    <tr key={team.team}>
                      <td className="px-3 py-2 font-medium text-foreground">{team.team}</td>
                      <td className="px-3 py-2 text-right">{formatUsd(team.totalSpend)}</td>
                      <td className="px-3 py-2 text-right">{formatUsd(team.spendAtRisk)}</td>
                      <td className="px-3 py-2 text-right font-medium text-foreground">
                        {Math.round(team.avgQuality)}
                      </td>
                      <td className="px-3 py-2 text-right">{team.prsOpened}</td>
                      <td className="px-3 py-2 text-right">{team.prsMerged}</td>
                      <td className="px-3 py-2 text-right">{formatPercent(team.mergeRate, 0)}</td>
                      <td className="px-3 py-2 text-right">{formatNumber(team.aiAssistedLines)}</td>
                      <td className="px-3 py-2 text-right">
                        {formatPercent(team.aiCodeSurvivalRate, 0)}
                      </td>
                      <td className="px-3 py-2 text-right">{team.securityScanFailures}</td>
                      <td className="px-3 py-2 text-sm text-foreground/80">
                        {team.recommendedAction}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

function summarizeTeam(team: string, rows: TeamWeeklyMetric[]) {
  const teamRows = rows.filter((r) => r.team === team);
  const totalSpend = teamRows.reduce((acc, r) => acc + r.totalSpendUsd, 0);
  const spendAtRisk = teamRows.reduce((acc, r) => acc + r.spendAtRiskUsd, 0);
  const prsOpened = teamRows.reduce((acc, r) => acc + r.prsOpened, 0);
  const prsMerged = teamRows.reduce((acc, r) => acc + r.prsMerged, 0);
  const aiAssistedLines = teamRows.reduce((acc, r) => acc + r.aiAssistedCommittedLines, 0);
  const securityScanFailures = teamRows.reduce((acc, r) => acc + r.securityScanFailures, 0);
  const avgQuality =
    teamRows.reduce((acc, r) => acc + r.avgQualityScore, 0) / Math.max(teamRows.length, 1);
  const aiCodeSurvivalRate =
    teamRows.reduce((acc, r) => acc + r.aiCodeSurvivalRate, 0) / Math.max(teamRows.length, 1);
  const mergeRate = prsOpened > 0 ? prsMerged / prsOpened : 0;
  const latest = teamRows[teamRows.length - 1];
  return {
    team,
    totalSpend,
    spendAtRisk,
    prsOpened,
    prsMerged,
    mergeRate,
    aiAssistedLines,
    aiCodeSurvivalRate,
    avgQuality,
    securityScanFailures,
    recommendedAction: latest?.recommendedAction ?? "",
  };
}

function pivotTeamWeekly(
  teamRows: TeamWeeklyMetric[],
  metric: keyof Pick<
    TeamWeeklyMetric,
    "totalSpendUsd" | "avgQualityScore" | "spendPerMergedPr" | "aiCodeSurvivalRate" | "spendAtRiskUsd"
  >,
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
  for (const row of data) {
    for (const team of teams) {
      if (!(team in row)) row[team] = 0;
    }
  }
  return { data, teams };
}
