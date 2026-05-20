import { Badge } from "@/components/ui/badge";
import type {
  CiStatus,
  DeploymentStatus,
  PrStatus,
  SecurityScanStatus,
} from "@/lib/data/types";

type StatusKind = "pr" | "ci" | "security" | "deployment";

interface StatusBadgeProps {
  kind: StatusKind;
  value: PrStatus | CiStatus | SecurityScanStatus | DeploymentStatus;
}

/**
 * Shared visual mapping for every status enum the dashboard renders. Single
 * source of truth so the PR Quality table and the Raw Data table render the
 * same color/label for the same underlying value.
 */
export function StatusBadge({ kind, value }: StatusBadgeProps) {
  const spec = STATUS_LOOKUP[kind][value as keyof (typeof STATUS_LOOKUP)[typeof kind]];
  if (!spec) {
    return <Badge variant="muted">{value}</Badge>;
  }
  return <Badge variant={spec.variant}>{spec.label}</Badge>;
}

type Variant = "success" | "info" | "warning" | "destructive" | "muted" | "outline";

const STATUS_LOOKUP: Record<
  StatusKind,
  Record<string, { variant: Variant; label: string }>
> = {
  pr: {
    merged: { variant: "success", label: "Merged" },
    closed: { variant: "muted", label: "Closed" },
    open: { variant: "info", label: "Open" },
    draft: { variant: "outline", label: "Draft" },
  },
  ci: {
    passed: { variant: "success", label: "CI passed" },
    failed: { variant: "destructive", label: "CI failed" },
    skipped: { variant: "muted", label: "CI skipped" },
    pending: { variant: "outline", label: "CI pending" },
  },
  security: {
    clean: { variant: "success", label: "Scan clean" },
    warnings: { variant: "warning", label: "Scan warnings" },
    blocked: { variant: "destructive", label: "Scan blocked" },
    not_scanned: { variant: "muted", label: "Not scanned" },
  },
  deployment: {
    deployed_prod: { variant: "success", label: "Deployed prod" },
    deployed_stage: { variant: "info", label: "Deployed stage" },
    not_deployed: { variant: "muted", label: "Not deployed" },
    rolled_back: { variant: "destructive", label: "Rolled back" },
  },
};
