import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { RecommendationCard } from "@/lib/data/types";

const GROUP_ACCENT: Record<RecommendationCard["group"], { stripe: string; badge: "success" | "coach" | "destructive" | "warning" }> = {
  Expand: { stripe: "bg-emerald-500", badge: "success" },
  Coach: { stripe: "bg-indigo-500", badge: "coach" },
  Control: { stripe: "bg-red-500", badge: "destructive" },
  Investigate: { stripe: "bg-amber-500", badge: "warning" },
};

interface ActionCardProps {
  recommendation: RecommendationCard;
}

/**
 * Visual representation of a single Recommended Action. Groups recommendations
 * by Expand / Coach / Control / Investigate using a left accent stripe so
 * grids of mixed actions stay scannable.
 */
export function ActionCard({ recommendation }: ActionCardProps) {
  const accent = GROUP_ACCENT[recommendation.group];
  return (
    <Card className="relative overflow-hidden">
      <span className={`absolute inset-y-0 left-0 w-1 ${accent.stripe}`} aria-hidden />
      <CardHeader className="pl-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={accent.badge}>{recommendation.group}</Badge>
          <CardTitle>{recommendation.target}</CardTitle>
          <span className="text-xs text-muted-foreground">· {recommendation.team}</span>
        </div>
        <CardDescription className="mt-1">{recommendation.reason}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 pl-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Supporting metrics
          </p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-foreground/90">
            {recommendation.supportingMetrics.map((metric) => (
              <li key={metric}>{metric}</li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Recommended action
          </p>
          <p className="mt-1 text-sm text-foreground/90">{recommendation.recommendedAction}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Expected outcome
          </p>
          <p className="mt-1 text-sm text-foreground/90">{recommendation.expectedOutcome}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Source signals
          </p>
          <div className="mt-1 flex flex-wrap gap-1">
            {recommendation.sourceSignals.map((signal) => (
              <Badge key={signal} variant="muted">{signal}</Badge>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
