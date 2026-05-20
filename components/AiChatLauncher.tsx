"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Sparkles } from "lucide-react";
import { AiChat } from "@/components/AiChat";
import { cn } from "@/lib/utils";

/**
 * AiChatLauncher — floating bottom-right button + chat panel host.
 *
 * Kept as a single client island so the rest of the layout can stay on the
 * server. State is intentionally ephemeral — the chat resets when the page
 * is refreshed, which matches expectations for a per-session executive
 * Q&A surface.
 *
 * Hidden on the AI Analyst landing page (`/`) because that page already IS
 * the chat surface; surfacing the floating launcher there would compete
 * with the main composer for attention.
 */
export function AiChatLauncher() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Suppress the launcher on the AI Analyst home page.
  if (pathname === "/") {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-lg shadow-slate-900/20 transition-all",
          "hover:-translate-y-0.5 hover:bg-slate-800 hover:shadow-xl hover:shadow-slate-900/25",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/40 focus-visible:ring-offset-2",
          open && "pointer-events-none opacity-0",
        )}
        aria-label="Open AI analyst chat"
      >
        <span className="relative inline-flex h-5 w-5 items-center justify-center">
          <span className="absolute inset-0 animate-ping rounded-full bg-sky-400/30" aria-hidden />
          <Sparkles className="h-4 w-4" />
        </span>
        Ask the AI analyst
      </button>
      <AiChat open={open} onClose={() => setOpen(false)} />
    </>
  );
}
