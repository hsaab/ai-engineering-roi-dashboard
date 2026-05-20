import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/PageHeader";
import { FormulaCard } from "@/components/FormulaCard";
import { getDashboardData } from "@/lib/data/getDashboardData";
import { RawDataClient } from "./RawDataClient";

/**
 * Raw Data & Calculations page (server component).
 *
 * Audience: executives, customer reviewers, and integration leads who need
 * to inspect *every* number on the dashboard. Renders raw developer-week
 * and PR-level tables with CSV export, then explains every derived formula
 * with a configurable worked example per developer.
 */
export default async function RawDataPage() {
  const data = await getDashboardData();

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Raw Data & Calculations"
        title="Auditable data and formulas"
        description={
          <span>
            Every number on the dashboard is derived from one of the two raw tables below. Each
            row carries source lineage and the calculation panel walks through every formula. CSV
            exports include the full dataset so the customer can run their own analysis.
          </span>
        }
      />

      <section className="grid gap-4 lg:grid-cols-2">
        <FormulaCard
          title="Quality Score"
          formula={`base = 100
- 20 × critical Bugbot findings
- 10 × high Bugbot findings
-  3 × medium Bugbot findings
-  1 × low Bugbot findings
- 25 × CI failure rate
-  5 × rework PRs
-  8 × security scan failures
- min(10, reviewerCommentCount / 4)    // review friction
+ min( 9, 3 × productionDeployments)   // deployment effectiveness
+ 5 if mergeRate > 0.75                // merge effectiveness
clamp to [0, 100]`}
          description={
            <>
              Quality Score is a <strong>configurable</strong> executive signal. In production, the
              customer would tune these weights to match their engineering standards and risk
              model. The intent is not absolute truth — it&apos;s a single comparable number to
              support decisions.
            </>
          }
          footer="Selecting a developer below shows the worked example for their aggregate window."
        />
        <FormulaCard
          title="Other derived metrics"
          formula={`Merge Rate                = PRs merged / PRs opened
Spend per Merged PR       = Cursor spend / PRs merged
AI Code Survival Rate     = AI lines in merged PRs / AI lines in all PRs
Spend at Risk             = sum( spend ) over developers in
                            Expensive Churn or Investigate buckets
Estimated Savings Opp.    = 0.30 × spend in Expensive Churn bucket`}
          description={
            <>
              Estimated Savings Opportunity uses a deliberately conservative 30% recovery
              assumption for the Expensive Churn bucket only. In production this would be tuned
              based on intervention effectiveness data.
            </>
          }
        />
      </section>

      <Card>
        <CardHeader>
          <CardTitle>ROI bucket classification rules</CardTitle>
          <CardDescription>
            Order of evaluation matters — the most specific signals win. All thresholds below are
            evaluated against window totals (8 weeks) or windowed averages; in production they
            would be configurable per customer.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ol className="list-decimal space-y-3 pl-5 text-sm text-foreground/90 leading-relaxed">
            <li>
              <strong>Expensive churn</strong>: spend ≥ $1,500 AND (avg qualityScore &lt; 50 OR
              prsMerged &lt; 13) AND (avg ciFailureRate &gt; 0.30 OR high + critical Bugbot ≥ 50).
            </li>
            <li>
              <strong>Investigate</strong>: any of context bloat (avgContextUsage ≥ 0.65 with
              prsMerged &lt; 20), AI volume not surviving (aiAssistedLines ≥ 6,000 with avg
              survival &lt; 0.45), or repeated security scan failures (≥ 8).
            </li>
            <li>
              <strong>AI power user producing value</strong>: spend ≥ $1,500 AND prsMerged ≥ 20
              AND avg qualityScore ≥ 75 AND productionDeployments ≥ 5.
            </li>
            <li>
              <strong>Efficient productive user</strong>: spend &lt; $1,500 AND avg qualityScore ≥
              75 AND prsMerged ≥ 15.
            </li>
            <li>
              <strong>Low adoption / monitor</strong>: spend &lt; $800 AND agentRuns &lt; 300 AND
              prsMerged &lt; 13.
            </li>
            <li>
              <strong>Coach</strong>: everything else — meaningful usage with quality that is
              improving or inconsistent.
            </li>
          </ol>
        </CardContent>
      </Card>

      <RawDataClient
        developerWeeklyMetrics={data.developerWeeklyMetrics}
        pullRequestMetrics={data.pullRequestMetrics}
      />
    </div>
  );
}
