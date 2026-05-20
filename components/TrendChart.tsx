"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  formatNumber,
  formatPercent,
  formatUsd,
  formatUsdPrecise,
} from "@/lib/utils";

/**
 * ValueKind controls axis + tooltip formatting on the chart. Encoded as an
 * enum instead of formatter functions so server components can render
 * TrendChart directly without violating the App Router boundary that
 * disallows passing functions to client components.
 */
export type ValueKind = "number" | "score" | "percent" | "usd" | "usdPrecise";

interface SeriesDefinition {
  /** Key on each data point that the series should read. */
  dataKey: string;
  /** Human-readable label shown in the legend + tooltip. */
  label: string;
  /** Stroke color (hex or CSS color). Series colors are chosen by callers
   *  so charts on the same page can stay visually consistent. */
  color: string;
  /** Override the chart-wide value kind for a particular series (optional). */
  valueKind?: ValueKind;
}

interface TrendChartProps {
  /** Array of rows shaped like { x: string, [key]: number }. */
  data: ReadonlyArray<Record<string, string | number>>;
  /** Key on each row used for the X axis (typically "weekStart" label). */
  xKey: string;
  /** Series to plot. */
  series: SeriesDefinition[];
  /** Value kind used for axis ticks and tooltip if a series doesn't override. */
  valueKind?: ValueKind;
  /** "line" (default) or "area" rendering. */
  variant?: "line" | "area";
  /** Chart height in pixels. */
  height?: number;
}

const DEFAULT_HEIGHT = 260;

const AXIS_FORMATTER: Record<ValueKind, (value: number) => string> = {
  number: (v) => formatNumber(v),
  score: (v) => `${Math.round(v)}`,
  percent: (v) => formatPercent(v, 0),
  usd: (v) => `$${Math.round(v).toLocaleString()}`,
  usdPrecise: (v) => `$${Math.round(v).toLocaleString()}`,
};

const TOOLTIP_FORMATTER: Record<ValueKind, (value: number) => string> = {
  number: (v) => formatNumber(v),
  score: (v) => `${Math.round(v)}`,
  percent: (v) => formatPercent(v, 1),
  usd: (v) => formatUsd(v),
  usdPrecise: (v) => formatUsdPrecise(v),
};

/**
 * Generic time-series chart used by Executive Overview and Team Trends pages.
 *
 * Wraps Recharts with consistent typography, grid, and color choices so
 * every trend chart on the dashboard reads the same way. Server components
 * can render this directly because all formatting is enum-driven.
 */
export function TrendChart({
  data,
  xKey,
  series,
  valueKind = "number",
  variant = "line",
  height = DEFAULT_HEIGHT,
}: TrendChartProps) {
  if (data.length === 0) {
    return (
      <div
        className="flex items-center justify-center rounded-md border border-dashed border-border text-xs text-muted-foreground"
        style={{ height }}
      >
        No data for the selected filters.
      </div>
    );
  }

  const Chart = variant === "area" ? AreaChart : LineChart;
  const seriesKindMap = new Map<string, ValueKind>();
  for (const s of series) {
    seriesKindMap.set(s.label, s.valueKind ?? valueKind);
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <Chart data={data as Record<string, string | number>[]} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
        <CartesianGrid stroke="hsl(220 13% 91%)" strokeDasharray="2 3" vertical={false} />
        <XAxis
          dataKey={xKey}
          stroke="hsl(220 9% 46%)"
          tick={{ fontSize: 11 }}
          tickMargin={6}
        />
        <YAxis
          stroke="hsl(220 9% 46%)"
          tick={{ fontSize: 11 }}
          tickFormatter={AXIS_FORMATTER[valueKind]}
          width={60}
        />
        <Tooltip
          contentStyle={{
            fontSize: 12,
            border: "1px solid hsl(220 13% 91%)",
            borderRadius: 6,
            boxShadow: "0 6px 16px rgba(15, 23, 42, 0.08)",
          }}
          labelStyle={{ fontWeight: 600, color: "hsl(222 22% 11%)" }}
          formatter={(value, key) => {
            const numeric = typeof value === "number" ? value : Number(value);
            const seriesKind = seriesKindMap.get(String(key)) ?? valueKind;
            return TOOLTIP_FORMATTER[seriesKind](numeric);
          }}
        />
        <Legend
          wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
          iconType="plainline"
        />
        {series.map((s) =>
          variant === "area" ? (
            <Area
              key={s.dataKey}
              type="monotone"
              dataKey={s.dataKey}
              name={s.label}
              stroke={s.color}
              strokeWidth={2}
              fill={s.color}
              fillOpacity={0.15}
              dot={false}
              activeDot={{ r: 4 }}
            />
          ) : (
            <Line
              key={s.dataKey}
              type="monotone"
              dataKey={s.dataKey}
              name={s.label}
              stroke={s.color}
              strokeWidth={2}
              dot={{ r: 2.5 }}
              activeDot={{ r: 4 }}
            />
          ),
        )}
      </Chart>
    </ResponsiveContainer>
  );
}
