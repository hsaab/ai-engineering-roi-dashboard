import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/PageHeader";
import { DataSourceTable } from "@/components/DataSourceTable";
import { DataLineageCard } from "@/components/DataLineageCard";
import { SourceBadge } from "@/components/SourceBadge";
import { getDashboardData } from "@/lib/data/getDashboardData";
import { sourceMapByOwner } from "@/lib/sourceMap";

/**
 * Data Sources page — explains the integration architecture without
 * marketing fluff. The audience is technical leadership at a Fortune 100
 * customer, so the page focuses on:
 *   1. What this prototype does today (MockDataProvider).
 *   2. What production would compose (providers + normalize layer).
 *   3. The data readiness checklist that gates production.
 *   4. Identity mapping + join strategy.
 *   5. Verbatim metric-to-source mapping table.
 */
export default async function DataSourcesPage() {
  const data = await getDashboardData();
  const dataSources = data.dataSources;
  const identityMap = data.identityMap;
  const grouped = sourceMapByOwner();

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Data Sources"
        title="Data lineage and integration plan"
        description={
          <span>
            Cursor provides the AI usage and AI-code-attribution side of the equation. Customer
            SDLC systems provide delivery and quality outcomes. This page maps every metric on the
            dashboard to its system of record and documents what is needed to switch from mock to
            real data.
          </span>
        }
      />

      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Current demo mode: seeded fake data</CardTitle>
            <CardDescription>How the dashboard composes data today.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-foreground/90 leading-relaxed">
            <p>
              This prototype currently uses{" "}
              <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">MockDataProvider</code>{" "}
              and representative data. No external APIs are called.
            </p>
            <pre className="overflow-x-auto rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-800">
{`MockDataProvider
  → normalized dashboard model (DeveloperWeeklyMetric[], PullRequestMetric[])
  → UI (every page reads only the normalized model)`}
            </pre>
            <p>
              No credentials, no PII, and no live system access are required. Pages render from
              static seed data sized to make every filter, table, and chart meaningful.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Production mode: composed providers</CardTitle>
            <CardDescription>
              How the same UI would render from real data with no UI rewrite.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-foreground/90 leading-relaxed">
            <p>
              The dashboard UI only consumes the normalized record types. Swapping providers means
              implementing the same{" "}
              <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">DataProvider</code>{" "}
              interface and running raw outputs through the normalization layer.
            </p>
            <pre className="overflow-x-auto rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-800">
{`Cursor APIs        ─┐
Azure DevOps       ─┤
CI/CD              ─┼─► normalize/* ─► joined dashboard model ─► executive UI
Security scanners  ─┤
Release tooling    ─┤
Work-item systems  ─┘`}
            </pre>
            <p>
              The normalize layer is responsible for mapping vendor-specific responses into the
              same{" "}
              <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">
                DeveloperWeeklyMetric
              </code>{" "}
              and{" "}
              <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">PullRequestMetric</code>{" "}
              shapes the prototype already uses.
            </p>
          </CardContent>
        </Card>
      </section>

      <DataLineageCard
        title="Data readiness checklist"
        description="What the customer would need to provide to move from this prototype to production data."
        items={[
          { label: "Cursor Admin API access (Enterprise)", status: "integration", description: "Pull spend (/teams/spend), usage events (/teams/filtered-usage-events), and daily usage (/teams/daily-usage-data) by user and time period." },
          { label: "Cursor Analytics API access (Enterprise)", status: "integration", description: "Pull model usage (/analytics/team/models, /analytics/by-user/models) and agent edits (/analytics/team/agent-edits)." },
          { label: "Cursor AI Code Tracking API access (Enterprise · Alpha)", status: "integration", description: "Per-commit AI line attribution via /analytics/ai-code/commits. Response shapes may change; workspace must be a single-root git repo." },
          { label: "Bugbot Analytics API + Bugbot enabled", status: "integration", description: "Pull /analytics/team/bugbot for per-PR findings by severity (high / medium / low — no `critical` tier in the public API)." },
          { label: "Azure DevOps PAT or OAuth app (Git read)", status: "integration", description: "Pull pull requests, reviewers, comment threads, commits, refs, and repositories from /git/...endpoints." },
          { label: "Azure Boards permissions (work item read)", status: "integration", description: "Pull /git/pullRequests/{id}/workitems and /wit/workitems/{id} for PR-to-work-item linkage." },
          { label: "Azure Pipelines pipeline + build access", status: "integration", description: "Pull /build/builds and /pipelines/{id}/runs for CI status per commit and per PR." },
          { label: "Azure Pipelines Releases (or other release tool)", status: "integration", description: "Pull /release/releases + /release/deployments for production deployment attribution." },
          { label: "Security scanner export/API access", status: "integration", description: "Pull SAST / dependency / container scan findings (JFrog, Snyk, SonarQube, Checkmarx, Veracode)." },
          { label: "Release/deployment data access", status: "integration", description: "Pull release records and production attribution from release tooling." },
          { label: "Identity mapping: Cursor email ↔ Azure DevOps identity", status: "integration", description: "Resolve the join from Cursor user emails to Azure DevOps identity descriptors and Git author emails." },
          { label: "Repo / service ownership mapping", status: "integration", description: "Resolve repos → owning teams and services for executive rollups." },
          { label: "Demo data set", status: "ready", description: "Representative seed data is bundled. No integration required to view the dashboard." },
        ]}
      />

      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Identity mapping</CardTitle>
            <CardDescription>
              Identity mapping is critical in production. Cursor usage is user/email-based while
              DevOps activity may use Git author email, Azure DevOps identity descriptor, or
              service-account identities.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 font-medium">Display name</th>
                    <th className="px-3 py-2 font-medium">Team</th>
                    <th className="px-3 py-2 font-medium">Cursor email</th>
                    <th className="px-3 py-2 font-medium">Azure DevOps email</th>
                    <th className="px-3 py-2 font-medium">Azure DevOps descriptor</th>
                    <th className="px-3 py-2 font-medium">Git author email</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {identityMap.map((row) => (
                    <tr key={row.developerId}>
                      <td className="px-3 py-2 font-medium">{row.displayName}</td>
                      <td className="px-3 py-2">{row.team}</td>
                      <td className="px-3 py-2 font-mono text-[11px]">{row.cursorUserEmail}</td>
                      <td className="px-3 py-2 font-mono text-[11px]">{row.azureDevOpsUserEmail}</td>
                      <td className="px-3 py-2 font-mono text-[11px]">{row.azureDevOpsDescriptor}</td>
                      <td className="px-3 py-2 font-mono text-[11px]">{row.gitAuthorEmail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Join strategy</CardTitle>
            <CardDescription>How a single executive metric is composed from multiple sources.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-foreground/90 leading-relaxed">
            <pre className="overflow-x-auto rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-800">
{`Cursor user email
  → identityMap lookup
  → Git author email / Azure DevOps identity descriptor
  → commit SHA
  → PR (Azure DevOps)
  → CI run (Azure Pipelines)
  → security scan (JFrog / Snyk / Sonar / Checkmarx / Veracode)
  → deployment / release (Azure Pipelines Releases / Harness / Spinnaker / ServiceNow)`}
            </pre>
            <p className="text-foreground/80">
              Each arrow is a deterministic join on the keys listed in the metric-to-source table
              below. Commit SHA is the canonical join from Cursor&apos;s AI attribution into the
              SDLC pipeline.
            </p>
            <p className="rounded-md border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-900">
              <strong>Note:</strong> Cursor provides the AI usage and AI-code attribution side of
              the equation. Customer SDLC systems provide delivery and quality outcomes. This
              prototype demonstrates the correlation layer.
            </p>
            <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              <strong>Azure DevOps caveat:</strong> Azure DevOps is commonly used as a system of
              record for repos, pull requests, work items, and Azure Pipelines. Production access
              depends on the customer&apos;s Azure DevOps permissions, project configuration, and
              available APIs or exports.
            </p>
          </CardContent>
        </Card>
      </section>

      <section>
        <Card>
          <CardHeader>
            <CardTitle>Owner system rollup</CardTitle>
            <CardDescription>
              How many metrics each owner system contributes — answers &quot;what comes from
              Cursor vs SDLC?&quot;.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {Object.entries(grouped).map(([owner, defs]) => (
                <div
                  key={owner}
                  className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm"
                >
                  <SourceBadge source={owner} />
                  <Badge variant="muted">{defs.length} metrics</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>

      <section>
        <Card>
          <CardHeader>
            <CardTitle>Metric-to-source mapping</CardTitle>
            <CardDescription>
              Verbatim from{" "}
              <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">lib/sourceMap.ts</code>.
              Each Cursor-owned row links to the exact public API endpoint and response field(s)
              that populate the displayed value (verified against{" "}
              <a
                href="https://cursor.com/docs/api"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sky-700 underline hover:text-sky-900"
              >
                cursor.com/docs/api
              </a>{" "}
              on 2026-05-20).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DataSourceTable rows={dataSources} />
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
