import type { ReactNode } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface FormulaCardProps {
  title: string;
  /** Human-readable formula. Rendered as monospace so executives can scan. */
  formula: string;
  /** Optional explanation/context paragraph. */
  description?: ReactNode;
  /** Optional inline footer (caveats, links). */
  footer?: ReactNode;
}

/**
 * FormulaCard — auditable explanation of a calculated metric. Used on the
 * Raw Data & Calculations page so executives can see exactly how each
 * number is computed.
 */
export function FormulaCard({ title, formula, description, footer }: FormulaCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <pre className="overflow-x-auto rounded-md bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-800">
          {formula}
        </pre>
        {description ? (
          <div className="text-sm text-foreground/80 leading-relaxed">{description}</div>
        ) : null}
        {footer ? <div className="text-xs text-muted-foreground">{footer}</div> : null}
      </CardContent>
    </Card>
  );
}
