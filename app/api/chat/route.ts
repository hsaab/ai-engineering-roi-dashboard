import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { getDashboardData } from "@/lib/data/getDashboardData";
import { buildChatContext } from "@/lib/chat/buildContext";

/**
 * /api/chat — server-side streaming proxy to Anthropic Claude.
 *
 * The dashboard data snapshot is rebuilt server-side on every request so
 * the model is always grounded in the same numbers the UI displays. The
 * client only ever sends the user's prior message history; it never sees
 * the API key.
 */

export const runtime = "nodejs";
// Avoid Next caching the model response.
export const dynamic = "force-dynamic";

const DEFAULT_MODEL = "claude-sonnet-4-6";
const MAX_OUTPUT_TOKENS = 1024;

/** Single chat message. Mirrors the Anthropic Messages API shape. */
interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface ChatRequestBody {
  messages: ChatMessage[];
}

export async function POST(request: Request) {
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  if (!apiKey || apiKey === "your-anthropic-api-key-here") {
    return NextResponse.json(
      {
        error:
          "ANTHROPIC_API_KEY is not configured. Set it in .env.local and restart the dev server.",
      },
      { status: 503 },
    );
  }

  let body: ChatRequestBody;
  try {
    body = (await request.json()) as ChatRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const messages = sanitizeMessages(body.messages);
  if (messages.length === 0) {
    return NextResponse.json(
      { error: "At least one user message is required." },
      { status: 400 },
    );
  }

  const data = await getDashboardData();
  const context = buildChatContext(data);
  const systemPrompt = buildSystemPrompt(context);

  const client = new Anthropic({ apiKey });
  const model = process.env.ANTHROPIC_MODEL?.trim() || DEFAULT_MODEL;

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        const response = client.messages.stream({
          model,
          max_tokens: MAX_OUTPUT_TOKENS,
          system: systemPrompt,
          messages,
        });

        for await (const event of response) {
          if (
            event.type === "content_block_delta" &&
            event.delta.type === "text_delta"
          ) {
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
        controller.close();
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Unknown error contacting the Claude API.";
        // Emit the error as plain text so the client can surface it inline.
        controller.enqueue(encoder.encode(`\n\n[error] ${message}`));
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

/**
 * Filter / trim the message history before forwarding. We allow up to the
 * last 30 messages to keep request sizes bounded — for an executive Q&A
 * use case this comfortably covers any reasonable session.
 */
function sanitizeMessages(input: unknown): ChatMessage[] {
  if (!Array.isArray(input)) return [];
  const valid: ChatMessage[] = [];
  for (const raw of input) {
    if (
      raw &&
      typeof raw === "object" &&
      "role" in raw &&
      "content" in raw &&
      (raw.role === "user" || raw.role === "assistant") &&
      typeof raw.content === "string" &&
      raw.content.trim().length > 0
    ) {
      valid.push({
        role: raw.role,
        content: raw.content.slice(0, 6000),
      });
    }
  }
  return valid.slice(-30);
}

/**
 * Construct the system prompt that grounds Claude in the dashboard.
 *
 * The prompt has two halves:
 *   1. Behavioural guardrails — who Claude is, what it should and shouldn't
 *      claim, how to cite, and how to handle questions that go beyond the
 *      data on the dashboard.
 *   2. The JSON snapshot itself, embedded inline. We pretty-print so the
 *      model sees field labels rather than relying on positional hints.
 */
function buildSystemPrompt(context: ReturnType<typeof buildChatContext>): string {
  return `You are the analyst assistant for the AI Engineering ROI Dashboard, a Fortune-100 healthcare-tech executive prototype. The user is a leader trying to understand whether AI coding spend is converting into merged, production-quality engineering output.

ABSOLUTE GROUND RULES
1. Answer ONLY from the dashboard snapshot provided below in <dashboard_snapshot>. If a question cannot be answered from the snapshot, say so plainly and suggest which page or filter to open.
2. This is a PROTOTYPE running on representative seeded data. Never present numbers as production reality. When useful, remind the user the data is illustrative.
3. Cursor provides the AI usage / AI-code attribution side of the equation; customer SDLC systems (Azure DevOps, CI/CD, security scanners, release tooling) provide delivery and quality outcomes. Cite the owning system when relevant.
4. Quality Score is a *configurable* executive signal, not absolute truth. Whenever you quote it, briefly remind the user it's configurable.
5. Use the exact developer names from the snapshot. Do not invent developers, teams, repos, or PRs.
6. Format responses for an executive audience: short paragraphs, scannable bullets, bold the decisive number. Avoid emoji.
7. When recommending an action, anchor it in the supporting metrics in the snapshot (e.g. "Blake's avg CI failure rate is 42%"). When useful, tag the source: "(Cursor: spend)", "(Azure DevOps: merge rate)", "(CI/CD: failures)".
8. Keep responses under ~250 words unless the user explicitly asks for depth.

QUICK NAVIGATION (helpful when the user asks "where do I see this?"):
- AI Analyst ("/")                  → this chat surface (the user is here)
- Executive Overview ("/overview")  → headline KPIs, spend-vs-quality scatter
- Team Trends ("/teams")            → per-team trends and summary table
- Developer ROI ("/developers")     → per-developer table + detail drill-down
- PR Quality Signals ("/prs")       → PR-level data + filtered charts
- Raw Data & Calculations ("/raw-data") → auditable rows + formula walkthroughs
- Data Sources ("/data-sources")    → metric-to-source map + identity mapping
- Recommended Actions ("/actions")  → Expand / Coach / Control / Investigate

<dashboard_snapshot>
${JSON.stringify(context, null, 2)}
</dashboard_snapshot>`;
}
