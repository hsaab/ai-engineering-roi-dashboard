"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCcw, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Message } from "@/components/chat/Message";
import { HomeComposer } from "@/components/chat/HomeComposer";
import { HomeKpiStrip, type HomeKpiChip } from "@/components/chat/HomeKpiStrip";
import { HomeSuggestedPrompts } from "@/components/chat/HomeSuggestedPrompts";
import { useAiChat } from "@/components/chat/useAiChat";
import type { ChatMessage, SuggestedPrompt } from "@/components/chat/types";

interface AiAnalystHomeProps {
  /** High-level KPI chips rendered above the hero/conversation. */
  kpiChips: HomeKpiChip[];
  /** Starter questions shown only in the empty/hero state. */
  suggestedPrompts: SuggestedPrompt[];
  /** Window label to ground the hero — e.g. "Mar 4 — Apr 22, 2024". */
  windowLabel: string;
}

const INTRO_MESSAGE: ChatMessage = {
  id: "intro",
  role: "assistant",
  content:
    "Hi — I'm the AI Analyst for this dashboard.\n\nI'm grounded in the live snapshot (12 developers, 6 teams, 8 weeks, 70+ PRs). Ask about a developer, team, repo, or recommendation, or pick a starter below.\n\n_Quality Score is configurable, and all data here is representative seed data._",
};

/**
 * AiAnalystHome — the ChatGPT-style landing page for the dashboard.
 *
 * Two visual phases:
 *   1. Empty state (hero): centered title, oversized composer, suggested
 *      prompt cards, and the KPI chip strip up top. Optimised for "I just
 *      arrived, what can I ask?".
 *   2. Active state (conversation): message list takes the page, composer
 *      pins to the bottom of the conversation column. KPI strip stays
 *      visible above so the executive doesn't lose the headline numbers.
 *
 * The chat engine is shared with the side panel (`useAiChat`), so once a
 * conversation is started the streaming behaviour and error handling match
 * exactly.
 */
export function AiAnalystHome({
  kpiChips,
  suggestedPrompts,
  windowLabel,
}: AiAnalystHomeProps) {
  const {
    messages,
    isStreaming,
    hasUserMessages,
    sendMessage,
    resetConversation,
  } = useAiChat({ introMessage: INTRO_MESSAGE });

  const [input, setInput] = useState("");
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Focus the hero composer on mount so the user can just start typing.
  useEffect(() => {
    requestAnimationFrame(() => inputRef.current?.focus());
  }, []);

  // Keep the message list pinned to the latest content as it streams in.
  useEffect(() => {
    if (!hasUserMessages) return;
    messagesEndRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [messages, isStreaming, hasUserMessages]);

  const submit = (text: string) => {
    setInput("");
    void sendMessage(text);
  };

  const onResetConversation = () => {
    resetConversation();
    setInput("");
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  return (
    <div className="flex min-h-[calc(100vh-9rem)] flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <HomeKpiStrip chips={kpiChips} />
        <p className="text-xs text-muted-foreground">{windowLabel}</p>
      </header>

      {hasUserMessages ? (
        <ActiveConversation
          messages={messages}
          isStreaming={isStreaming}
          messagesEndRef={messagesEndRef}
          input={input}
          onInputChange={setInput}
          onSubmit={() => submit(input)}
          onReset={onResetConversation}
          inputRef={inputRef}
        />
      ) : (
        <EmptyHero
          windowLabel={windowLabel}
          input={input}
          onInputChange={setInput}
          onSubmit={() => submit(input)}
          onSubmitText={submit}
          isStreaming={isStreaming}
          inputRef={inputRef}
          suggestedPrompts={suggestedPrompts}
        />
      )}
    </div>
  );
}

/* -- subviews -------------------------------------------------------- */

interface EmptyHeroProps {
  windowLabel: string;
  input: string;
  onInputChange: (v: string) => void;
  /** Submit the current composer input — used by the textarea form. */
  onSubmit: () => void;
  /**
   * Submit an arbitrary text string directly, skipping composer state. Used
   * by the suggested-prompt cards so a click immediately fires the request
   * without waiting for a React state flush.
   */
  onSubmitText: (text: string) => void;
  isStreaming: boolean;
  inputRef: React.RefObject<HTMLTextAreaElement>;
  suggestedPrompts: SuggestedPrompt[];
}

/**
 * EmptyHero — the "first paint" experience. Centered narrow column with a
 * brief greeting, the oversized composer, and starter prompts.
 */
function EmptyHero({
  windowLabel,
  input,
  onInputChange,
  onSubmit,
  onSubmitText,
  isStreaming,
  inputRef,
  suggestedPrompts,
}: EmptyHeroProps) {
  return (
    <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-8 py-6">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-md shadow-slate-900/20">
          <Sparkles className="h-5 w-5" />
        </span>
        <div className="space-y-1">
          <h1 className="text-3xl font-semibold tracking-tight text-foreground md:text-4xl">
            What do you want to know about your AI engineering ROI?
          </h1>
          <p className="text-sm text-muted-foreground">
            Grounded in the {windowLabel.toLowerCase().replace("—", "to")} dashboard snapshot.{" "}
            <Badge variant="muted" className="ml-1 align-middle">
              Claude Sonnet 4.6
            </Badge>
          </p>
        </div>
      </div>

      <HomeComposer
        ref={inputRef}
        value={input}
        onChange={onInputChange}
        onSubmit={onSubmit}
        isStreaming={isStreaming}
        size="hero"
      />

      <div className="space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          Try one of these
        </p>
        <HomeSuggestedPrompts
          prompts={suggestedPrompts}
          onPick={(prompt) => {
            // Clicking a card should immediately fire the request. We call
            // `onSubmitText` directly with the prompt instead of writing it
            // into the textarea first — going through `onInputChange` would
            // require a React re-render before `onSubmit` could see the new
            // value, so the previous "set input then call onSubmit" flow
            // silently submitted an empty string.
            onInputChange("");
            onSubmitText(prompt);
          }}
          disabled={isStreaming}
        />
      </div>
    </section>
  );
}

interface ActiveConversationProps {
  messages: ChatMessage[];
  isStreaming: boolean;
  messagesEndRef: React.RefObject<HTMLDivElement>;
  input: string;
  onInputChange: (v: string) => void;
  onSubmit: () => void;
  onReset: () => void;
  inputRef: React.RefObject<HTMLTextAreaElement>;
}

/**
 * ActiveConversation — message stream + pinned compact composer. Used after
 * the user has sent at least one message.
 */
function ActiveConversation({
  messages,
  isStreaming,
  messagesEndRef,
  input,
  onInputChange,
  onSubmit,
  onReset,
  inputRef,
}: ActiveConversationProps) {
  return (
    <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4">
      <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-slate-900 text-white">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <span className="text-sm font-semibold text-foreground">AI Analyst</span>
          <Badge variant="muted">Claude Sonnet 4.6</Badge>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:bg-slate-50 hover:text-foreground"
        >
          <RotateCcw className="h-3 w-3" />
          New chat
        </button>
      </div>

      <ul className="flex flex-1 flex-col gap-4">
        {messages.map((msg) => (
          <li key={msg.id}>
            <Message message={msg} variant="page" />
          </li>
        ))}
      </ul>
      <div ref={messagesEndRef} />

      <div className="sticky bottom-2 z-10">
        <HomeComposer
          ref={inputRef}
          value={input}
          onChange={onInputChange}
          onSubmit={onSubmit}
          isStreaming={isStreaming}
          size="compact"
        />
      </div>
    </section>
  );
}
