/**
 * Centralized palette used by every chart on the dashboard so series colors
 * stay consistent across pages. Kept outside `components/` so server code
 * (e.g. precomputed chart configs) can import without dragging in client
 * dependencies.
 */
export const COLORS = {
  // Primary executive accent — used for the most important series on a chart.
  primary: "#0f172a",
  // Secondary brand-ish accent used for quality/positive trends.
  positive: "#16a34a",
  // Risk / negative signal.
  risk: "#dc2626",
  // Info / informational.
  info: "#0ea5e9",
  // Coach / mixed.
  coach: "#6366f1",
  // Warn / investigate.
  warn: "#d97706",
  // Slate muted line.
  muted: "#94a3b8",
} as const;

/**
 * Stable color assignment for the six demo teams. Charts that plot all
 * teams use this map so the same color always represents the same team
 * across the dashboard.
 */
export const TEAM_COLOR: Record<string, string> = {
  "Claims Platform": "#0ea5e9",
  "Member Portal": "#dc2626",
  "Payments": "#16a34a",
  "Eligibility": "#d97706",
  "Data Services": "#6366f1",
  "Developer Platform": "#0f172a",
};

/** Fallback used for teams that don't appear in the map above. */
export const FALLBACK_TEAM_COLOR = "#64748b";
