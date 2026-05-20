import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { MarkdownContent } from "@/components/chat/MarkdownContent";
import type { ChatMessage } from "@/components/chat/types";

interface MessageProps {
  message: ChatMessage;
  /** Visual style. "panel" matches the side panel; "page" is wider. */
  variant?: "panel" | "page";
}

/**
 * Message — render a single chat bubble.
 *
 * Two visual variants:
 *   - `panel` (default) is tighter for the side panel; bubbles hug the rails.
 *   - `page` widens the bubbles for the full-page AI Analyst layout.
 *
 * Bubbles are built so a streaming assistant message visually animates with
 * a subtle pulsing caret until the stream closes.
 */
export function Message({ message, variant = "panel" }: MessageProps) {
  if (message.role === "user") {
    return (
      <div className={cn("flex flex-col items-end gap-1", variant === "panel" ? "ml-6" : "ml-10")}>
        <div
          className={cn(
            "rounded-2xl rounded-tr-sm bg-slate-900 px-3 py-2 text-sm text-white shadow-sm",
            variant === "page" && "px-4 py-2.5 text-[15px] leading-relaxed",
          )}
        >
          {message.content}
        </div>
        <span className="pr-1 text-[10px] uppercase tracking-wide text-muted-foreground">
          You
        </span>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col items-start gap-1", variant === "panel" ? "mr-6" : "mr-10")}>
      <div
        className={cn(
          "rounded-2xl rounded-tl-sm border bg-card px-3 py-2 text-sm leading-relaxed text-foreground/90 shadow-sm",
          variant === "page" && "px-4 py-3 text-[15px]",
          message.error ? "border-red-200 bg-red-50/60 text-red-900" : "border-border",
        )}
      >
        {message.content ? (
          <MarkdownContent content={message.content} />
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <Loader2 className="h-3 w-3 animate-spin" />
            Thinking…
          </span>
        )}
        {message.streaming && message.content ? (
          <span className="ml-1 inline-block h-3 w-1.5 -translate-y-px animate-pulse rounded-sm bg-slate-400 align-middle" />
        ) : null}
      </div>
      <span className="pl-1 text-[10px] uppercase tracking-wide text-muted-foreground">
        AI Analyst
      </span>
    </div>
  );
}
