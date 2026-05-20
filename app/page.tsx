import { AiAnalystHome } from "@/components/AiAnalystHome";
import { getDashboardData } from "@/lib/data/getDashboardData";
import { formatPercent, formatUsd } from "@/lib/utils";
import type { HomeKpiChip } from "@/components/chat/HomeKpiStrip";
import type { SuggestedPrompt } from "@/components/chat/types";

/**
 * Home page — AI Analyst landing.
 *
 * The user's first impression of the dashboard is a ChatGPT-style prompt
 * with three high-level numbers up top. Every other report (Executive
 * Overview, Team Trends, Developer ROI, etc.) lives in the sidebar.
 *
 * Why server-render?
 *   - We need the headline KPIs (spend, quality, spend-at-risk) to be in
 *     the markup before the page paints, so the user sees real numbers
 *     immediately rather than a loading flash.
 *   - The chat itself is interactive and is hosted by the client component
 *     `AiAnalystHome` — only that subtree opts into client rendering.
 */
export default async function AiAnalystLandingPage() {
  const data = await getDashboardData();
  const summary = data.executiveSummary;

  // Tiny, deliberately-chosen KPI strip. The user lands on a chat page —
  // these chips give just enough numeric context to anchor the conversation
  // without competing with the prompt.
  const kpiChips: HomeKpiChip[] = [
    {
      label: "Total AI Spend",
      value: formatUsd(summary.totalSpendUsd),
      helper: "Window total",
      tone: "neutral",
    },
    {
      label: "Avg Quality Score",
      value: Math.round(summary.averageQualityScore).toString(),
      helper: "0–100, configurable",
      tone: "positive",
    },
    {
      label: "Spend at Risk",
      value: formatUsd(summary.spendAtRiskUsd),
      helper: `${formatPercent(
        summary.spendAtRiskUsd / Math.max(summary.totalSpendUsd, 1),
        0,
      )} of spend`,
      tone: "negative",
    },
    {
      label: "Power Users",
      value: summary.powerUserCount.toString(),
      helper: "High spend, high quality",
      tone: "info",
    },
  ];

  return (
    <AiAnalystHome
      kpiChips={kpiChips}
      suggestedPrompts={SUGGESTED_PROMPTS}
      windowLabel={summary.windowLabel}
    />
  );
}

/**
 * Default starter questions on the AI Analyst home. Chosen to span the four
 * executive intents (overall ROI, risk, individual targeting, action) so a
 * new visitor can pick any card and immediately see what the chat is good
 * for.
 */
const SUGGESTED_PROMPTS: SuggestedPrompt[] = [
  {
    category: "ROI overview",
    prompt:
      "Summarize how AI coding spend is converting into merged, production-quality output this window.",
  },
  {
    category: "Spend at risk",
    prompt:
      "Where is our AI spend most at risk, and what should we do about it?",
  },
  {
    category: "Top performers",
    prompt:
      "Which developers are converting AI spend into merged production output, and what can we learn from them?",
  },
  {
    category: "Team comparison",
    prompt:
      "Which team has the strongest AI ROI, and which is the most concerning?",
  },
  {
    category: "Targeted coaching",
    prompt:
      "Why is Blake Rivera flagged as Expensive Churn, and what action should we take?",
  },
  {
    category: "Recommended actions",
    prompt:
      "Summarize the top three recommended actions and the data behind them.",
  },
];
