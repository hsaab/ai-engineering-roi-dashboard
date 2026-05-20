import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/PageHeader";
import { ActionCard } from "@/components/ActionCard";
import { getDashboardData } from "@/lib/data/getDashboardData";
import type { RecommendationCard } from "@/lib/data/types";

const GROUP_ORDER: RecommendationCard["group"][] = [
  "Expand",
  "Coach",
  "Control",
  "Investigate",
];

const GROUP_DESCRIPTION: Record<RecommendationCard["group"], string> = {
  Expand:
    "Developers and teams where AI investment is producing high-quality, merged, deployed output. Codify and scale.",
  Coach:
    "Meaningful usage with inconsistent or improving quality. Lean into enablement: smaller PRs, plan mode, review checklists.",
  Control:
    "High spend without converted output. Apply temporary controls (premium model caps, plan mode, automated review) while coaching.",
  Investigate:
    "Mixed signals worth a closer look: low AI code survival on large output, repeated security findings.",
};

const GROUP_TONE: Record<RecommendationCard["group"], "success" | "coach" | "destructive" | "warning"> = {
  Expand: "success",
  Coach: "coach",
  Control: "destructive",
  Investigate: "warning",
};

/**
 * Recommended Actions page — translates the analytical view into concrete
 * leadership decisions. Cards are grouped by Expand / Coach / Control /
 * Investigate so the executive sees the action axis first and the metric
 * support second.
 */
export default async function RecommendedActionsPage() {
  const data = await getDashboardData();
  const recommendations = data.recommendations;
  const grouped = groupRecommendations(recommendations);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Recommended Actions"
        title="Targeted leadership decisions"
        description={
          <span>
            Each recommendation pairs a target (developer or team) with the supporting metrics,
            recommended action, expected outcome, and source signals used to derive the
            recommendation. Use this view to brief team leads or to track an action through to its
            measurable outcome.
          </span>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {GROUP_ORDER.map((group) => (
          <Card key={group}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>{group}</CardTitle>
                <Badge variant={GROUP_TONE[group]}>{grouped[group]?.length ?? 0}</Badge>
              </div>
              <CardDescription>{GROUP_DESCRIPTION[group]}</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="text-sm space-y-1 text-foreground/80">
                {(grouped[group] ?? []).map((r) => (
                  <li key={r.id}>
                    <span className="font-medium text-foreground">{r.target}</span>
                    <span className="text-muted-foreground"> · {r.team}</span>
                  </li>
                ))}
                {(grouped[group] ?? []).length === 0 ? (
                  <li className="text-xs text-muted-foreground">No items in this group.</li>
                ) : null}
              </ul>
            </CardContent>
          </Card>
        ))}
      </section>

      {GROUP_ORDER.map((group) => (
        <section key={group} className="space-y-3">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-foreground">{group}</h2>
            <Badge variant={GROUP_TONE[group]}>
              {grouped[group]?.length ?? 0} {(grouped[group]?.length ?? 0) === 1 ? "action" : "actions"}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">{GROUP_DESCRIPTION[group]}</p>
          <div className="grid gap-4 lg:grid-cols-2">
            {(grouped[group] ?? []).map((r) => (
              <ActionCard key={r.id} recommendation={r} />
            ))}
            {(grouped[group] ?? []).length === 0 ? (
              <div className="rounded-md border border-dashed border-border p-6 text-sm text-muted-foreground">
                No {group.toLowerCase()} actions in the current window.
              </div>
            ) : null}
          </div>
        </section>
      ))}
    </div>
  );
}

function groupRecommendations(rows: RecommendationCard[]) {
  return rows.reduce<Record<RecommendationCard["group"], RecommendationCard[]>>(
    (acc, row) => {
      const list = acc[row.group] ?? [];
      list.push(row);
      acc[row.group] = list;
      return acc;
    },
    { Expand: [], Coach: [], Control: [], Investigate: [] },
  );
}
