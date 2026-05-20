"use client";

import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
  ReferenceLine,
  Label,
} from "recharts";
import type { RoiBucket } from "@/lib/data/types";

export interface ScatterPoint {
  developerName: string;
  team: string;
  cursorSpendUsd: number;
  qualityScore: number;
  aiAssistedLines: number;
  roiBucket: RoiBucket;
}

/** Map ROI bucket to a fill color for scatter bubbles. */
const BUCKET_COLOR: Record<RoiBucket, string> = {
  "AI power user producing value": "#16a34a",
  "Efficient productive user": "#0ea5e9",
  "Expensive churn": "#dc2626",
  "Low adoption / monitor": "#94a3b8",
  "Investigate": "#d97706",
  "Coach": "#6366f1",
};

interface SpendQualityScatterProps {
  points: ScatterPoint[];
  /** Used to draw the quadrant divider on the X axis. */
  spendDivider: number;
  /** Used to draw the quadrant divider on the Y axis (0-100). */
  qualityDivider: number;
  height?: number;
}

/**
 * 2x2 scatter plot: spend on X, quality on Y, bubble size = AI lines,
 * color = ROI bucket.
 *
 * Quadrants are labeled directly on the chart so executives can read it
 * without a legend cross-reference:
 *   - High spend / High quality  → Scale best practices
 *   - Low  spend / High quality  → Efficient operators
 *   - High spend / Low  quality  → Cost/risk hotspots
 *   - Low  spend / Low  quality  → Enablement opportunity
 */
export function SpendQualityScatter({
  points,
  spendDivider,
  qualityDivider,
  height = 380,
}: SpendQualityScatterProps) {
  if (points.length === 0) {
    return (
      <div
        className="flex items-center justify-center rounded-md border border-dashed border-border text-xs text-muted-foreground"
        style={{ height }}
      >
        No developers match the selected filters.
      </div>
    );
  }

  const grouped: Record<RoiBucket, ScatterPoint[]> = {
    "AI power user producing value": [],
    "Efficient productive user": [],
    "Expensive churn": [],
    "Low adoption / monitor": [],
    "Investigate": [],
    "Coach": [],
  };
  for (const point of points) {
    grouped[point.roiBucket].push(point);
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <ScatterChart margin={{ top: 16, right: 24, bottom: 24, left: 24 }}>
        <CartesianGrid stroke="hsl(220 13% 91%)" strokeDasharray="2 3" />
        <XAxis
          type="number"
          dataKey="cursorSpendUsd"
          name="Cursor spend (USD)"
          stroke="hsl(220 9% 46%)"
          tick={{ fontSize: 11 }}
          tickFormatter={(v) => `$${Math.round(v).toLocaleString()}`}
        >
          <Label value="Cursor spend (USD, total over window)" position="insideBottom" offset={-12} style={{ fontSize: 11, fill: "hsl(220 9% 46%)" }} />
        </XAxis>
        <YAxis
          type="number"
          dataKey="qualityScore"
          name="Quality Score"
          domain={[0, 100]}
          stroke="hsl(220 9% 46%)"
          tick={{ fontSize: 11 }}
        >
          <Label
            value="Quality Score (0–100)"
            angle={-90}
            position="insideLeft"
            style={{ fontSize: 11, fill: "hsl(220 9% 46%)", textAnchor: "middle" }}
          />
        </YAxis>
        <ZAxis type="number" dataKey="aiAssistedLines" range={[80, 600]} name="AI-assisted lines" />
        <ReferenceLine x={spendDivider} stroke="hsl(220 9% 46%)" strokeDasharray="4 4">
          <Label value={`Spend median ≈ $${Math.round(spendDivider).toLocaleString()}`} position="insideTopRight" style={{ fontSize: 10, fill: "hsl(220 9% 46%)" }} />
        </ReferenceLine>
        <ReferenceLine y={qualityDivider} stroke="hsl(220 9% 46%)" strokeDasharray="4 4">
          <Label value={`Quality median ≈ ${Math.round(qualityDivider)}`} position="insideRight" style={{ fontSize: 10, fill: "hsl(220 9% 46%)" }} />
        </ReferenceLine>
        <Tooltip
          cursor={{ stroke: "hsl(220 13% 91%)" }}
          contentStyle={{
            fontSize: 12,
            border: "1px solid hsl(220 13% 91%)",
            borderRadius: 6,
            boxShadow: "0 6px 16px rgba(15, 23, 42, 0.08)",
          }}
          formatter={(value: number, key: string) => {
            if (key === "cursorSpendUsd") return [`$${Math.round(value).toLocaleString()}`, "Spend"];
            if (key === "qualityScore") return [Math.round(value), "Quality"];
            if (key === "aiAssistedLines") return [Math.round(value).toLocaleString(), "AI lines"];
            return [value, key];
          }}
          content={({ active, payload }) => {
            if (!active || !payload || payload.length === 0) return null;
            const datum = payload[0].payload as ScatterPoint;
            return (
              <div className="rounded-md border border-border bg-popover px-3 py-2 text-xs shadow-lg">
                <div className="font-semibold text-foreground">{datum.developerName}</div>
                <div className="text-muted-foreground">{datum.team}</div>
                <div className="mt-1">Spend: ${Math.round(datum.cursorSpendUsd).toLocaleString()}</div>
                <div>Quality: {Math.round(datum.qualityScore)}</div>
                <div>AI lines: {Math.round(datum.aiAssistedLines).toLocaleString()}</div>
                <div className="mt-1 text-foreground/70">{datum.roiBucket}</div>
              </div>
            );
          }}
        />
        {(Object.keys(grouped) as RoiBucket[]).map((bucket) =>
          grouped[bucket].length === 0 ? null : (
            <Scatter
              key={bucket}
              name={bucket}
              data={grouped[bucket]}
              fill={BUCKET_COLOR[bucket]}
              fillOpacity={0.75}
              stroke="white"
              strokeWidth={1}
            />
          ),
        )}
      </ScatterChart>
    </ResponsiveContainer>
  );
}
