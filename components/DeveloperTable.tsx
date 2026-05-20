"use client";

import { useMemo, useState } from "react";
import {
  formatNumber,
  formatPercent,
  formatUsd,
  formatUsdPrecise,
} from "@/lib/utils";
import { BucketBadge } from "@/components/BucketBadge";
import type { DeveloperSummary } from "@/lib/metrics";
import { cn } from "@/lib/utils";

interface DeveloperTableProps {
  developers: DeveloperSummary[];
  /** Callback when a developer row is clicked. */
  onSelect?: (developerId: string) => void;
  /** Optional id of the currently selected developer (highlight row). */
  selectedDeveloperId?: string | null;
}

type SortKey =
  | "developerName"
  | "team"
  | "totalSpendUsd"
  | "agentRuns"
  | "premiumModelUsagePct"
  | "avgContextUsagePct"
  | "prsOpened"
  | "prsMerged"
  | "mergeRate"
  | "aiAssistedCommittedLines"
  | "aiCodeSurvivalRate"
  | "qualityScore"
  | "ciFailureRate"
  | "bugbotFindingsTotal"
  | "spendPerMergedPr";

type SortDir = "asc" | "desc";

interface Column {
  key: SortKey;
  label: string;
  align?: "left" | "right";
  /** When true, render as a sticky-ish leftmost column. */
  primary?: boolean;
}

const COLUMNS: Column[] = [
  { key: "developerName", label: "Developer", primary: true },
  { key: "team", label: "Team" },
  { key: "totalSpendUsd", label: "Total spend", align: "right" },
  { key: "agentRuns", label: "Agent runs", align: "right" },
  { key: "premiumModelUsagePct", label: "Premium %", align: "right" },
  { key: "avgContextUsagePct", label: "Context %", align: "right" },
  { key: "prsOpened", label: "PRs opened", align: "right" },
  { key: "prsMerged", label: "PRs merged", align: "right" },
  { key: "mergeRate", label: "Merge rate", align: "right" },
  { key: "aiAssistedCommittedLines", label: "AI lines", align: "right" },
  { key: "aiCodeSurvivalRate", label: "AI survival", align: "right" },
  { key: "qualityScore", label: "Quality", align: "right" },
  { key: "ciFailureRate", label: "CI fail", align: "right" },
  { key: "bugbotFindingsTotal", label: "Bugbot total", align: "right" },
  { key: "spendPerMergedPr", label: "Spend / merged PR", align: "right" },
];

/**
 * Sortable developer summary table used on the Developer ROI page.
 *
 * Sorting is implemented client-side because the dataset is small enough
 * (~12 developers) that a server round-trip is not necessary. Filters are
 * applied upstream and the sorted-projection is the only state held here.
 */
export function DeveloperTable({
  developers,
  onSelect,
  selectedDeveloperId,
}: DeveloperTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>("totalSpendUsd");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const sorted = useMemo(
    () => sortDevelopers(developers, sortKey, sortDir),
    [developers, sortKey, sortDir],
  );

  const handleSort = (key: SortKey) => {
    if (key === sortKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "developerName" || key === "team" ? "asc" : "desc");
    }
  };

  if (developers.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
        No developers match the selected filters.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-muted-foreground">
          <tr>
            {COLUMNS.map((col) => (
              <th
                key={col.key}
                className={cn(
                  "whitespace-nowrap px-3 py-2 font-medium",
                  col.align === "right" && "text-right",
                )}
              >
                <button
                  type="button"
                  className="flex items-center gap-1 hover:text-foreground"
                  onClick={() => handleSort(col.key)}
                >
                  <span>{col.label}</span>
                  {sortKey === col.key ? (
                    <span aria-hidden>{sortDir === "asc" ? "▲" : "▼"}</span>
                  ) : null}
                </button>
              </th>
            ))}
            <th className="whitespace-nowrap px-3 py-2 font-medium">ROI bucket</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {sorted.map((row) => {
            const isSelected = selectedDeveloperId === row.developerId;
            const bugbotTotal =
              row.bugbotCriticalFindings +
              row.bugbotHighFindings +
              row.bugbotMediumFindings +
              row.bugbotLowFindings;
            return (
              <tr
                key={row.developerId}
                onClick={() => onSelect?.(row.developerId)}
                className={cn(
                  "cursor-pointer transition-colors hover:bg-slate-50",
                  isSelected && "bg-sky-50/70",
                )}
              >
                <td className="whitespace-nowrap px-3 py-2 font-medium text-foreground">
                  {row.developerName}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-foreground/80">{row.team}</td>
                <td className="whitespace-nowrap px-3 py-2 text-right">
                  {formatUsd(row.totalSpendUsd)}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-right">
                  {formatNumber(row.agentRuns)}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-right">
                  {formatPercent(row.premiumModelUsagePct, 0)}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-right">
                  {formatPercent(row.avgContextUsagePct, 0)}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-right">{row.prsOpened}</td>
                <td className="whitespace-nowrap px-3 py-2 text-right">{row.prsMerged}</td>
                <td className="whitespace-nowrap px-3 py-2 text-right">
                  {formatPercent(row.mergeRate, 0)}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-right">
                  {formatNumber(row.aiAssistedCommittedLines)}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-right">
                  {formatPercent(row.aiCodeSurvivalRate, 0)}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-right font-medium text-foreground">
                  {Math.round(row.qualityScore)}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-right">
                  {formatPercent(row.ciFailureRate, 0)}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-right">{bugbotTotal}</td>
                <td className="whitespace-nowrap px-3 py-2 text-right">
                  {formatUsdPrecise(row.spendPerMergedPr)}
                </td>
                <td className="whitespace-nowrap px-3 py-2">
                  <BucketBadge bucket={row.roiBucket} short />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function sortDevelopers(
  developers: DeveloperSummary[],
  key: SortKey,
  dir: SortDir,
): DeveloperSummary[] {
  const sorted = [...developers].sort((a, b) => {
    const left = getSortValue(a, key);
    const right = getSortValue(b, key);
    if (typeof left === "string" && typeof right === "string") {
      return left.localeCompare(right);
    }
    return (left as number) - (right as number);
  });
  return dir === "desc" ? sorted.reverse() : sorted;
}

function getSortValue(d: DeveloperSummary, key: SortKey): string | number {
  if (key === "bugbotFindingsTotal") {
    return (
      d.bugbotCriticalFindings +
      d.bugbotHighFindings +
      d.bugbotMediumFindings +
      d.bugbotLowFindings
    );
  }
  const value = d[key as keyof DeveloperSummary];
  if (typeof value === "number" || typeof value === "string") return value;
  return 0;
}
