import { PageHeader } from "@/components/PageHeader";
import { getDashboardData } from "@/lib/data/getDashboardData";
import { summarizeDeveloper } from "@/lib/metrics";
import { DevelopersClient } from "./DevelopersClient";

/**
 * Developer ROI page (server component).
 *
 * Server side: pulls normalized dashboard data and pre-aggregates per-developer
 * summaries so the client component only deals with rendering + filtering.
 * Per-week and PR rows are passed through so the detail panel can compute
 * trend charts client-side.
 */
export default async function DeveloperRoiPage() {
  const data = await getDashboardData();
  const developers = aggregateByDeveloper(data.developerWeeklyMetrics);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Developer ROI"
        title="Per-developer cost-effectiveness"
        description={
          <span>
            Rich, sortable per-developer view of Cursor spend vs production-quality output. Click a
            row to drill into trends and the rationale behind the ROI bucket.
          </span>
        }
      />
      <DevelopersClient
        developers={developers}
        developerWeeklyMetrics={data.developerWeeklyMetrics}
        pullRequestMetrics={data.pullRequestMetrics}
      />
    </div>
  );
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
