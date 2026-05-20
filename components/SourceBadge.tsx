import { Badge } from "@/components/ui/badge";

interface SourceBadgeProps {
  /** A free-form source-system label (e.g. "Cursor Admin API"). */
  source: string;
}

/**
 * SourceBadge — small visual tag for the system-of-record behind a metric.
 *
 * Color encoding tells the executive at a glance whether a metric is
 * Cursor-sourced (sky), customer SDLC sourced (slate), or derived
 * (indigo). This is intentionally simple — exact owner string is rendered
 * verbatim so the lineage table always matches the badge.
 */
export function SourceBadge({ source }: SourceBadgeProps) {
  const lowered = source.toLowerCase();
  const variant: "info" | "muted" | "coach" | "outline" = lowered.includes("cursor")
    ? "info"
    : lowered.includes("azure") ||
        lowered.includes("ci") ||
        lowered.includes("pipeline") ||
        lowered.includes("scanner") ||
        lowered.includes("security") ||
        lowered.includes("release") ||
        lowered.includes("incident") ||
        lowered.includes("sdlc") ||
        lowered.includes("boards")
      ? "muted"
      : lowered.includes("derived") || lowered.includes("computed")
        ? "coach"
        : "outline";
  return <Badge variant={variant}>{source}</Badge>;
}
