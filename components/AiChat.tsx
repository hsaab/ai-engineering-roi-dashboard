"use client";

import { useEffect, useRef, useState } from "react";
import { Sparkles, Send, X, RotateCcw, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Message } from "@/components/chat/Message";
import { useAiChat } from "@/components/chat/useAiChat";
import type { ChatMessage } from "@/components/chat/types";

interface AiChatProps {
  open: boolean;
  onClose: () => void;
}

const SUGGESTED_PROMPTS: string[] = [
  "Which developers are converting AI spend into merged production output?",
  "Where is our spend most at risk, and what should we do about it?",
  "Why is Blake Rivera flagged as Expensive Churn?",
  "How does Avery Stone's workflow compare to Elliot Vega's?",
  "Which team has the strongest AI ROI, and which is the most concerning?",
  "Summarize the top three recommended actions and the data behind them.",
];

const INTRO_MESSAGE: ChatMessage = {
  id: "intro",
  role: "assistant",
  content:
    "Hi — I'm grounded in the live dashboard snapshot (12 developers, 6 teams, 8 weeks, 70+ PRs).\n\nAsk me about a specific developer, team, repo, or recommendation, or pick a starter below.\n\n_Quality Score is a configurable signal, and all data here is representative seed data._",
};

/**
 * AiChat — slide-in side panel for executive Q&A with Claude.
 *
 * This is the *contextual* surface — it appears as an overlay so an executive
 * can keep a report in view while asking follow-up questions. The full-page
 * landing experience lives in `components/AiAnalystHome.tsx` and shares the
 * same chat engine via `useAiChat`.
 */
export function AiChat({ open, onClose }: AiChatProps) {
  const {
    messages,
    isStreaming,
    hasUserMessages,
    sendMessage,
    resetConversation,
  } = useAiChat({ introMessage: INTRO_MESSAGE });

  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  // Focus the composer when the panel opens.
  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  // Keep the message list pinned to the bottom as content grows.
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isStreaming]);

  // Close gracefully on Esc.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const submit = (text: string) => {
    setInput("");
    void sendMessage(text);
  };

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    submit(input);
  };

  const onResetConversation = () => {
    resetConversation();
    setInput("");
  };

  return (
    <>
      {/* Backdrop. Soft tint so the dashboard stays visible. */}
      <div
        className={cn(
          "fixed inset-0 z-40 bg-slate-900/20 backdrop-blur-[2px] transition-opacity",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={onClose}
        aria-hidden
      />

      <aside
        className={cn(
          "fixed right-0 top-0 z-50 flex h-full w-full max-w-[460px] flex-col border-l border-border bg-background shadow-2xl transition-transform duration-300 ease-out",
          open ? "translate-x-0" : "translate-x-full",
        )}
        aria-hidden={!open}
        aria-label="AI analyst chat"
      >
        <header className="flex items-start justify-between gap-3 border-b border-border bg-gradient-to-b from-slate-50 to-background px-5 py-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-slate-900 text-white">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              <h2 className="text-sm font-semibold tracking-tight text-foreground">
                AI Analyst
              </h2>
              <Badge variant="muted">Claude Sonnet 4.6</Badge>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Grounded in the current dashboard snapshot. Responses are advisory only —
              this prototype runs on representative data.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-slate-100 hover:text-foreground"
            aria-label="Close chat"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-4">
          <ul className="flex flex-col gap-4">
            {messages.map((msg) => (
              <li key={msg.id}>
                <Message message={msg} variant="panel" />
              </li>
            ))}
            {!hasUserMessages ? (
              <li className="mt-2">
                <PanelSuggestedPrompts
                  prompts={SUGGESTED_PROMPTS}
                  onPick={(prompt) => submit(prompt)}
                  disabled={isStreaming}
                />
              </li>
            ) : null}
          </ul>
        </div>

        <form
          onSubmit={onSubmit}
          className="border-t border-border bg-card/40 p-3"
        >
          <div className="flex items-end gap-2 rounded-lg border border-border bg-background p-2 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-1">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  submit(input);
                }
              }}
              rows={1}
              placeholder="Ask about a developer, team, repo, or recommendation…"
              className="flex-1 resize-none bg-transparent px-2 py-1.5 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-none"
              style={{ maxHeight: 140 }}
              disabled={isStreaming}
            />
            <Button
              type="submit"
              size="icon"
              disabled={isStreaming || input.trim().length === 0}
              aria-label="Send message"
            >
              {isStreaming ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Press Enter to send, Shift+Enter for newline.</span>
            {hasUserMessages ? (
              <button
                type="button"
                onClick={onResetConversation}
                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-muted-foreground transition-colors hover:bg-slate-100 hover:text-foreground"
              >
                <RotateCcw className="h-3 w-3" />
                New chat
              </button>
            ) : null}
          </div>
        </form>
      </aside>
    </>
  );
}

/* -- subcomponents ---------------------------------------------------- */

/**
 * Side-panel-only starter prompts. The full-page experience renders a much
 * richer card grid and so does not share this component.
 */
function PanelSuggestedPrompts({
  prompts,
  onPick,
  disabled,
}: {
  prompts: string[];
  onPick: (prompt: string) => void;
  disabled: boolean;
}) {
  return (
    <div className="rounded-lg border border-dashed border-border bg-slate-50/60 p-3">
      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        Try one of these
      </p>
      <div className="flex flex-col gap-1.5">
        {prompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => onPick(prompt)}
            disabled={disabled}
            className="rounded-md border border-border bg-background px-2.5 py-1.5 text-left text-xs text-foreground/80 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>
    </div>
  );
}
