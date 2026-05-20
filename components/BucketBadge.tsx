import { Badge } from "@/components/ui/badge";
import type { RoiBucket } from "@/lib/data/types";

/**
 * Map each ROI bucket to a consistent badge variant + short label.
 * Keeping this centralized means every page renders the same color/label
 * combination for a given bucket.
 */
const BUCKET_VARIANT: Record<
  RoiBucket,
  { variant: "success" | "info" | "destructive" | "muted" | "warning" | "coach"; short: string }
> = {
  "AI power user producing value": { variant: "success", short: "Power user" },
  "Efficient productive user": { variant: "info", short: "Efficient" },
  "Expensive churn": { variant: "destructive", short: "Expensive churn" },
  "Low adoption / monitor": { variant: "muted", short: "Low adoption" },
  "Investigate": { variant: "warning", short: "Investigate" },
  "Coach": { variant: "coach", short: "Coach" },
};

interface BucketBadgeProps {
  bucket: RoiBucket;
  /** When true, render the short label; otherwise the full bucket name. */
  short?: boolean;
}

export function BucketBadge({ bucket, short = false }: BucketBadgeProps) {
  const spec = BUCKET_VARIANT[bucket];
  return <Badge variant={spec.variant}>{short ? spec.short : bucket}</Badge>;
}
