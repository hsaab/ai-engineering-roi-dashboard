"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import type { ChatMessage } from "@/components/chat/types";

interface UseAiChatOptions {
  /** Optional intro/welcome message rendered before any user input. */
  introMessage?: ChatMessage;
}

interface UseAiChatResult {
  /** All messages in display order, including the intro pseudo-message. */
  messages: ChatMessage[];
  /** True while a request is in-flight or streaming a response. */
  isStreaming: boolean;
  /** True once the user has sent at least one message. */
  hasUserMessages: boolean;
  /** Send a new user message and stream the assistant response. */
  sendMessage: (text: string) => Promise<void>;
  /** Clear the conversation back to the intro state. */
  resetConversation: () => void;
}

/**
 * useAiChat — central conversation engine for the AI Analyst surfaces.
 *
 * Responsibilities:
 *   1. Maintain the message thread (user + assistant) in component state.
 *   2. POST the running thread to `/api/chat` and stream the response back
 *      into the in-progress assistant message.
 *   3. Surface terminal states (network error, server error, abort) as
 *      inline `error: true` messages so the UI can style them distinctly.
 *
 * The hook deliberately does NOT own input state. Each surface (side panel
 * vs full page) renders its own composer because the interactions and
 * focus management differ slightly.
 */
export function useAiChat(options: UseAiChatOptions = {}): UseAiChatResult {
  const initialMessages = options.introMessage ? [options.introMessage] : [];
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [isStreaming, setIsStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isStreaming) return;

      const userMessage: ChatMessage = {
        id: makeId(),
        role: "user",
        content: trimmed,
      };
      const assistantId = makeId();
      const assistantPlaceholder: ChatMessage = {
        id: assistantId,
        role: "assistant",
        content: "",
        streaming: true,
      };

      // Build the message history the API expects. Strip the intro pseudo-
      // message and any prior errored bubbles — those would only confuse
      // the model.
      const history = messages
        .filter((m) => m.id !== "intro" && !m.error)
        .map(({ role, content }) => ({ role, content }));

      setMessages((current) => [...current, userMessage, assistantPlaceholder]);
      setIsStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: [...history, { role: "user", content: trimmed }],
          }),
          signal: controller.signal,
        });

        if (!response.ok || !response.body) {
          const errorText = await safeReadJsonError(response);
          updateAssistantMessage(setMessages, assistantId, errorText, {
            streaming: false,
            error: true,
          });
          return;
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          updateAssistantMessage(setMessages, assistantId, buffer);
        }
        // Flush any remaining bytes through the decoder.
        buffer += decoder.decode();
        updateAssistantMessage(setMessages, assistantId, buffer, {
          streaming: false,
        });
      } catch (error) {
        if (controller.signal.aborted) {
          updateAssistantMessage(
            setMessages,
            assistantId,
            "Response cancelled.",
            { streaming: false, error: true },
          );
        } else {
          const message =
            error instanceof Error ? error.message : "Network error.";
          updateAssistantMessage(setMessages, assistantId, message, {
            streaming: false,
            error: true,
          });
        }
      } finally {
        setIsStreaming(false);
        abortRef.current = null;
      }
    },
    [messages, isStreaming],
  );

  const resetConversation = useCallback(() => {
    if (isStreaming) abortRef.current?.abort();
    setMessages(initialMessages);
    // initialMessages is recomputed from props on every render; that's fine
    // because the effect only runs on user-initiated reset.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isStreaming, options.introMessage]);

  const hasUserMessages = useMemo(
    () => messages.some((m) => m.role === "user"),
    [messages],
  );

  return {
    messages,
    isStreaming,
    hasUserMessages,
    sendMessage,
    resetConversation,
  };
}

/* -- helpers ---------------------------------------------------------- */

function makeId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Update an in-progress assistant message immutably. Used for both streaming
 * deltas and terminal updates (final content, error, abort).
 */
function updateAssistantMessage(
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>,
  assistantId: string,
  content: string,
  patch: Partial<Pick<ChatMessage, "streaming" | "error">> = {},
) {
  setMessages((current) =>
    current.map((msg) =>
      msg.id === assistantId ? { ...msg, content, ...patch } : msg,
    ),
  );
}

/**
 * Try to extract a friendly error message from a non-OK Response body.
 * The /api/chat endpoint returns JSON `{ error }` for known failure modes.
 */
async function safeReadJsonError(response: Response): Promise<string> {
  try {
    const json = (await response.json()) as { error?: string };
    if (typeof json.error === "string" && json.error.length > 0) return json.error;
  } catch {
    // Fall through to status-based message.
  }
  return `Request failed (${response.status} ${response.statusText}).`;
}
