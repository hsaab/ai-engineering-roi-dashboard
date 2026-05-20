import { ArrowUpRight } from "lucide-react";
import type { SuggestedPrompt } from "@/components/chat/types";

interface HomeSuggestedPromptsProps {
  prompts: SuggestedPrompt[];
  onPick: (prompt: string) => void;
  disabled?: boolean;
}

/**
 * HomeSuggestedPrompts — card grid of starter questions on the AI Analyst
 * landing page. Designed for the empty state: each card exposes a small
 * category label plus the actual question, mirroring the ChatGPT new-chat
 * layout so executives know what they can ask without typing.
 */
export function HomeSuggestedPrompts({ prompts, onPick, disabled }: HomeSuggestedPromptsProps) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {prompts.map((item) => (
        <button
          key={item.prompt}
          type="button"
          onClick={() => onPick(item.prompt)}
          disabled={disabled}
          className="group flex flex-col gap-1 rounded-xl border border-border bg-card px-4 py-3 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50"
        >
          <div className="flex items-center justify-between gap-2">
            {item.category ? (
              <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                {item.category}
              </span>
            ) : (
              <span aria-hidden />
            )}
            <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground transition-colors group-hover:text-foreground" />
          </div>
          <p className="text-sm leading-relaxed text-foreground/85 group-hover:text-foreground">
            {item.prompt}
          </p>
        </button>
      ))}
    </div>
  );
}
