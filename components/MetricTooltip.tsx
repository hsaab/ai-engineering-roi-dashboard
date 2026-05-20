"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface MetricTooltipProps {
  /** The visible label (e.g. column header text). */
  label: ReactNode;
  /** The tooltip content shown on hover/focus — kept short and executive. */
  hint: ReactNode;
  /** Optional className for the trigger. */
  className?: string;
}

/**
 * MetricTooltip — lightweight tooltip used to explain non-obvious metric
 * names in tables and KPI cards.
 *
 * Implementation is intentionally not Radix-based — the dashboard renders
 * many of these in tables and avoiding portals keeps the bundle small and
 * scroll behavior predictable. Tooltip is rendered with CSS rather than
 * JS positioning to keep hydration cheap.
 */
export function MetricTooltip({ label, hint, className }: MetricTooltipProps) {
  const [open, setOpen] = useState(false);

  return (
    <span
      className={cn("relative inline-flex items-center", className)}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      tabIndex={0}
    >
      <span className="border-b border-dotted border-muted-foreground/60 text-foreground/90">
        {label}
      </span>
      {open ? (
        <span
          role="tooltip"
          className="absolute left-1/2 top-full z-30 mt-1 w-64 -translate-x-1/2 rounded-md border border-border bg-popover px-3 py-2 text-xs leading-relaxed text-popover-foreground shadow-lg"
        >
          {hint}
        </span>
      ) : null}
    </span>
  );
}
