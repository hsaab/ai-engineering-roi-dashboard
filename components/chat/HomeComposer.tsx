"use client";

import { forwardRef } from "react";
import { Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";

interface HomeComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  isStreaming: boolean;
  /** Visually larger input for the empty-state hero composer. */
  size?: "hero" | "compact";
  placeholder?: string;
}

/**
 * HomeComposer — the chat input used on the AI Analyst landing page.
 *
 * Two visual sizes:
 *   - `hero` is the centered, oversized composer used before any messages.
 *   - `compact` is the pinned-bottom composer used once the conversation
 *     has started so it doesn't dominate the message list.
 *
 * Submission semantics match every common chat surface: Enter to send,
 * Shift+Enter for a newline. The submit button is disabled while streaming
 * and while the input is empty.
 */
export const HomeComposer = forwardRef<HTMLTextAreaElement, HomeComposerProps>(
  function HomeComposer(
    { value, onChange, onSubmit, isStreaming, size = "hero", placeholder },
    ref,
  ) {
    const onKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        if (!isStreaming && value.trim().length > 0) {
          onSubmit();
        }
      }
    };

    const isHero = size === "hero";

    return (
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!isStreaming && value.trim().length > 0) {
            onSubmit();
          }
        }}
        className="w-full"
      >
        <div
          className={
            isHero
              ? "flex items-end gap-2 rounded-2xl border border-border bg-card p-3 shadow-lg shadow-slate-900/[0.04] transition-all focus-within:border-slate-400 focus-within:shadow-xl focus-within:shadow-slate-900/[0.06]"
              : "flex items-end gap-2 rounded-xl border border-border bg-card p-2 shadow-sm transition-all focus-within:border-slate-400"
          }
        >
          <textarea
            ref={ref}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={onKeyDown}
            rows={isHero ? 2 : 1}
            placeholder={placeholder ?? "Ask anything about your AI engineering ROI data…"}
            className={
              isHero
                ? "flex-1 resize-none bg-transparent px-3 py-2 text-base leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-none"
                : "flex-1 resize-none bg-transparent px-2 py-1.5 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-none"
            }
            style={{ maxHeight: isHero ? 220 : 160 }}
            disabled={isStreaming}
            aria-label="Ask the AI analyst"
          />
          <Button
            type="submit"
            size={isHero ? "default" : "icon"}
            disabled={isStreaming || value.trim().length === 0}
            aria-label="Send message"
          >
            {isStreaming ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <Send className="h-4 w-4" />
                {isHero ? <span className="ml-2 text-sm">Ask</span> : null}
              </>
            )}
          </Button>
        </div>
        <p className="mt-2 text-[11px] text-muted-foreground">
          Press Enter to send, Shift+Enter for a newline. Responses are advisory and run on
          representative seed data.
        </p>
      </form>
    );
  },
);
