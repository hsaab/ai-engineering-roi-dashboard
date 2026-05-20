import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface HomeKpiChip {
  label: string;
  value: string;
  /** Optional one-line caption rendered under the value. */
  helper?: string;
  /** Visual tone — drives the dot color. */
  tone?: "neutral" | "positive" | "warning" | "negative" | "info";
  icon?: ReactNode;
}

const TONE_DOT: Record<NonNullable<HomeKpiChip["tone"]>, string> = {
  neutral: "bg-slate-400",
  positive: "bg-emerald-500",
  warning: "bg-amber-500",
  negative: "bg-red-500",
  info: "bg-sky-500",
};

/**
 * HomeKpiStrip — small horizontal row of high-level chips above the chat.
 *
 * Intentionally minimal. The home page is a chat-first experience; we show
 * just enough numeric context that the executive isn't staring at a blank
 * page, but never enough to compete with the prompt for attention. For the
 * full numeric breakdown, the chip strip points at the Executive Overview.
 */
export function HomeKpiStrip({ chips }: { chips: HomeKpiChip[] }) {
  return (
    <div className="flex flex-wrap items-stretch gap-2">
      {chips.map((chip) => (
        <div
          key={chip.label}
          className="flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2 shadow-sm"
        >
          <span
            className={cn(
              "h-2 w-2 shrink-0 rounded-full",
              TONE_DOT[chip.tone ?? "neutral"],
            )}
            aria-hidden
          />
          <div className="flex flex-col">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              {chip.label}
            </span>
            <span className="text-sm font-semibold text-foreground">
              {chip.value}
            </span>
            {chip.helper ? (
              <span className="text-[11px] text-muted-foreground">{chip.helper}</span>
            ) : null}
          </div>
        </div>
      ))}
    </div>
  );
}
