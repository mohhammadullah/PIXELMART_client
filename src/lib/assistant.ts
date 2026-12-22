import { apiFetch } from "@/lib/session";

export type AssistantChatTurn = {
  role: "user" | "assistant";
  content: string;
};

export type AssistantChatResponse = {
  reply: string;
  degraded?: boolean;
};

export class AssistantRequestError extends Error {
  readonly status: number | null;
  readonly code: string | null;

  constructor(message: string, options: { status?: number | null; code?: string | null } = {}) {
    super(message);
    this.name = "AssistantRequestError";
    this.status = options.status ?? null;
    this.code = options.code ?? null;
  }
}

export function getAssistantErrorMessage(error: unknown): string {
  if (error instanceof AssistantRequestError) {
    if (error.status === 401) return "Please sign in to use the AI assistant.";
    if (error.status === 403) return "Your account cannot use the AI assistant right now.";
    if (error.status === 429) return "You're sending messages too quickly. Please wait a moment and try again.";
    return error.message || "The AI assistant is unavailable right now. Please try again.";
  }
  if (error instanceof Error && error.message) return error.message;
  return "The AI assistant is unavailable right now. Please try again.";
}

export async function sendAssistantChat(
  message: string,
  history: AssistantChatTurn[],
): Promise<AssistantChatResponse> {
  const response = await apiFetch("/api/assistant/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, history }),
  });

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const record = payload && typeof payload === "object" ? (payload as Record<string, unknown>) : null;
    const messageText =
      (typeof record?.error === "string" && record.error) ||
      (typeof record?.message === "string" && record.message) ||
      "The AI assistant is unavailable right now. Please try again.";
    const code = typeof record?.code === "string" ? record.code : null;
    throw new AssistantRequestError(messageText, { status: response.status, code });
  }

  const record = payload && typeof payload === "object" ? (payload as Record<string, unknown>) : null;
  const reply = typeof record?.reply === "string" ? record.reply.trim() : "";
  if (!reply) {
    throw new AssistantRequestError("Received an unexpected assistant response.", {
      status: response.status,
      code: "MALFORMED_RESPONSE",
    });
  }
  return { reply, degraded: record?.degraded === true };
}
