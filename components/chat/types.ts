/**
 * Shared types for the AI Analyst chat surfaces.
 *
 * Two surfaces consume these types today:
 *   1. The slide-in side panel `AiChat` (launched from any report page).
 *   2. The full-page `AiAnalystHome` experience rendered at `/`.
 *
 * Keeping the types in a single file makes it easy to add a third surface
 * (e.g. a workspace inspector) without re-deriving shapes.
 */

/** Single chat message tracked in component state. */
export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  /** True while a streaming assistant message hasn't finished yet. */
  streaming?: boolean;
  /** True if the message represents an error returned by the server. */
  error?: boolean;
}

/** Suggested-prompt chip rendered before any conversation has started. */
export interface SuggestedPrompt {
  /** Optional short label rendered above the question (e.g. "Spend"). */
  category?: string;
  /** The actual question text that gets sent to the model on click. */
  prompt: string;
}
