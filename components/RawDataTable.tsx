"use client";

import { type ReactNode, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface RawColumn<T> {
  key: string;
  label: string;
  /**
   * Optional cell renderer; otherwise the raw value is stringified.
   * Returns `ReactNode` so source-lineage columns can render clickable
   * chips while plain columns return strings.
   */
  render?: (row: T) => ReactNode;
  /** Whether to right-align (typically numeric). */
  align?: "left" | "right";
  /**
   * Optional CSV cell renderer that overrides the visible render. CSV
   * export must always produce a string, even when the visible cell is
   * rich content.
   */
  csv?: (row: T) => string;
}

interface RawDataTableProps<T> {
  rows: ReadonlyArray<T>;
  columns: RawColumn<T>[];
  /** CSV file name without extension. */
  csvFileName: string;
  /** Optional title shown above the export button. */
  title?: string;
  /** Optional helper rendered next to the title. */
  description?: string;
  /** Cap visible rows to avoid huge DOM. CSV exports the full dataset. */
  maxRows?: number;
}

/**
 * Generic auditable table with CSV export. Used on the Raw Data &
 * Calculations page to show every value that flows into a derived metric.
 *
 * Implementation notes:
 * - Sorting is intentionally omitted; the table is sorted at the data layer
 *   to reflect the canonical week/PR ordering. Auditability beats UX flexibility.
 * - CSV generation uses a basic field escaper. The dataset is fully
 *   trusted (mock data) so we don't need to worry about formula injection.
 */
export function RawDataTable<T>({
  rows,
  columns,
  csvFileName,
  title,
  description,
  maxRows = 200,
}: RawDataTableProps<T>) {
  const [showAll, setShowAll] = useState(false);

  const visibleRows = useMemo(() => {
    if (showAll) return rows;
    return rows.slice(0, maxRows);
  }, [rows, showAll, maxRows]);

  const onExport = () => {
    const headers = columns.map((c) => quoteCsv(c.label)).join(",");
    const body = rows
      .map((row) =>
        columns
          .map((col) => {
            // Prefer the explicit CSV serializer when supplied — visible
            // renderers may return React nodes (e.g. clickable chips) that
            // cannot be coerced to a CSV cell.
            const raw =
              col.csv
                ? col.csv(row)
                : col.render
                  ? typeof col.render === "function"
                    ? stringifyCell(col.render(row))
                    : ""
                  : String((row as Record<string, unknown>)[col.key] ?? "");
            return quoteCsv(raw);
          })
          .join(","),
      )
      .join("\n");
    const csv = `${headers}\n${body}\n`;
    downloadCsv(`${csvFileName}.csv`, csv);
  };

  return (
    <div className="space-y-3">
      {(title || description) && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            {title ? <h3 className="text-base font-semibold text-foreground">{title}</h3> : null}
            {description ? (
              <p className="text-xs text-muted-foreground">{description}</p>
            ) : null}
          </div>
          <Button variant="outline" size="sm" onClick={onExport}>
            Export CSV
          </Button>
        </div>
      )}
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-muted-foreground">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={cn(
                    "whitespace-nowrap px-3 py-2 font-medium",
                    col.align === "right" && "text-right",
                  )}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {visibleRows.map((row, idx) => (
              <tr key={(row as { id?: string }).id ?? idx} className="align-top">
                {columns.map((col) => {
                  const rendered = col.render
                    ? col.render(row)
                    : String((row as Record<string, unknown>)[col.key] ?? "");
                  // Rich-content cells (e.g. lineage chips) must be allowed
                  // to wrap; plain-text cells stay on a single line so the
                  // numeric grid stays readable.
                  const isRichContent =
                    rendered !== null &&
                    typeof rendered !== "string" &&
                    typeof rendered !== "number";
                  return (
                    <td
                      key={col.key}
                      className={cn(
                        "px-3 py-2 font-mono text-[11px] text-foreground/80",
                        !isRichContent && "whitespace-nowrap",
                        col.align === "right" && "text-right",
                      )}
                    >
                      {rendered}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > maxRows ? (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Showing {visibleRows.length} of {rows.length} rows. CSV export contains the full
            dataset.
          </span>
          <Button variant="outline" size="sm" onClick={() => setShowAll((v) => !v)}>
            {showAll ? "Show first " + maxRows : "Show all " + rows.length}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Best-effort string coercion for cell renderers that return React nodes
 * but lack a dedicated CSV serializer. Used by the export pipeline so a
 * missing `csv` doesn't blow up CSV generation.
 */
function stringifyCell(value: ReactNode): string {
  if (value == null || typeof value === "boolean") return "";
  if (typeof value === "string" || typeof value === "number") return String(value);
  // For JSX nodes (e.g. lineage chips), fall back to empty — callers that
  // need a CSV value must provide an explicit `csv` serializer.
  return "";
}

/** Escape a single CSV field. Wraps in quotes when needed. */
function quoteCsv(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/** Trigger a download of the given CSV string in the browser. */
function downloadCsv(filename: string, csv: string) {
  if (typeof window === "undefined") return;
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
