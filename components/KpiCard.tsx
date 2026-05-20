import type { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type KpiTone = "neutral" | "positive" | "warning" | "negative" | "info";

interface KpiCardProps {
  /** Short label shown above the number, e.g. "Total AI Spend". */
  label: string;
  /** Pre-formatted value (KpiCard never formats; callers control units). */
  value: string;
  /** Optional supporting line: trend, comparison, percentage, etc. */
  helper?: ReactNode;
  /** Optional footnote rendered in muted text below the helper. */
  footnote?: ReactNode;
  /** Visual tone — used for a thin accent stripe on the left edge. */
  tone?: KpiTone;
  /** Optional icon (e.g. lucide-react component). */
  icon?: ReactNode;
}

const TONE_STRIPE: Record<KpiTone, string> = {
  neutral: "bg-slate-300",
  positive: "bg-emerald-500",
  warning: "bg-amber-500",
  negative: "bg-red-500",
  info: "bg-sky-500",
};

/**
 * KpiCard — compact metric tile used on every page's hero row. Designed for
 * an executive audience: large readable number, small label, optional
 * supporting line. Tone stripe gives a quick visual cue without being
 * decorative.
 */
export function KpiCard({ label, value, helper, footnote, tone = "neutral", icon }: KpiCardProps) {
  return (
    <Card className="relative overflow-hidden">
      <div className={cn("absolute inset-y-0 left-0 w-1", TONE_STRIPE[tone])} aria-hidden />
      <CardContent className="flex flex-col gap-1 p-5 pl-6">
        <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wide text-muted-foreground">
          <span>{label}</span>
          {icon ? <span className="text-muted-foreground">{icon}</span> : null}
        </div>
        <div className="text-2xl font-semibold tracking-tight text-foreground md:text-[1.7rem]">
          {value}
        </div>
        {helper ? <div className="text-xs text-foreground/70">{helper}</div> : null}
        {footnote ? <div className="text-[11px] text-muted-foreground">{footnote}</div> : null}
      </CardContent>
    </Card>
  );
}
