import { PageHeader } from "@/components/PageHeader";
import { getDashboardData } from "@/lib/data/getDashboardData";
import { PrsClient } from "./PrsClient";

/**
 * PR Quality Signals page (server component).
 *
 * Renders a server-prepared dataset and hands it to the client component
 * for filtering. Charts are rendered client-side so they can react to
 * filters without round-tripping.
 */
export default async function PrQualitySignalsPage() {
  const data = await getDashboardData();
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="PR Quality Signals"
        title="Per-PR quality, CI, security, and deployment outcomes"
        description={
          <span>
            Every merged or in-flight PR with its AI attribution, automated review findings, CI
            outcome, security scan status, and deployment status. Use the filters to focus on
            high-risk PRs or a particular repo / developer.
          </span>
        }
      />
      <PrsClient
        pullRequestMetrics={data.pullRequestMetrics}
        developerWeeklyMetrics={data.developerWeeklyMetrics}
      />
    </div>
  );
}
