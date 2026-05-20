import type { ReactNode } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface IntegrationStatus {
  label: string;
  /** Visual status — "Ready" for mock data, "Needs integration" otherwise. */
  status: "ready" | "integration";
  /** Short text explaining what the integration would unlock. */
  description: string;
}

interface DataLineageCardProps {
  title?: ReactNode;
  description?: ReactNode;
  items: IntegrationStatus[];
}

/**
 * DataLineageCard — visualizes the production data-readiness checklist.
 * Each row is a system the dashboard would integrate with, plus a clear
 * "ready for demo" vs "integration required" status badge.
 */
export function DataLineageCard({
  title = "Data readiness checklist",
  description,
  items,
}: DataLineageCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      <CardContent>
        <ul className="space-y-3">
          {items.map((item) => (
            <li
              key={item.label}
              className="flex flex-col gap-1 rounded-md border border-border p-3 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="space-y-1">
                <p className="text-sm font-medium text-foreground">{item.label}</p>
                <p className="text-xs text-muted-foreground leading-relaxed">{item.description}</p>
              </div>
              <Badge variant={item.status === "ready" ? "success" : "warning"}>
                {item.status === "ready" ? "Ready for demo: Mock data" : "Integration required"}
              </Badge>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
