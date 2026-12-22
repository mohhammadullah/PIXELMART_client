"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";

import { useSession } from "@/components/auth/session-provider";
import { getAssistantErrorMessage, sendAssistantChat, type AssistantChatTurn } from "@/lib/assistant";
import {
  RecommendationRequestError,
  fetchDiscoveryCategories,
  fetchForYouRecommendations,
  fetchTrendingRecommendations,
  getRecommendationErrorMessage,
} from "@/lib/recommendations";
import { fetchPublicProducts } from "@/lib/products";

type AssistantItem = { kind: "product" | "category"; title: string; href: string; summary?: string };
type ChatMessage = {
  id: number;
  role: "user" | "assistant";
  text: string;
  items: AssistantItem[];
  pending?: boolean;
  error?: boolean;
  query?: string;
};

const SUGGESTED_QUESTIONS = [
  "Trending products",
  "Browse categories",
  "Your recommendations",
  "Explore products",
];

const WELCOME_TEXT =
  "Hi! I'm the PixelMart assistant. Ask me about products, categories, or how to find what you need — I’ll answer using live marketplace data.";

const GUIDANCE_TEXT =
  "I can look up trending products, browse categories, your personalized recommendations, or explore products. Try one of the suggested questions.";

function isForYouQuery(query: string): boolean {
  const normalized = query.toLowerCase().trim();
  if (normalized === "your recommendations") return true;
  // Only treat as a personalized-recommendations request when intent is clearly for the user.
  return /\b(for you|your recommendations?|recommend(?:ation)?s? for me|recommend me|personalized recommendations?|what should i (?:buy|get))\b/.test(
    normalized,
  );
}

function toErrorMessage(error: unknown): string {
  if (error instanceof RecommendationRequestError) return getRecommendationErrorMessage(error);
  return getAssistantErrorMessage(error);
}

async function resolveCatalogQuery(query: string): Promise<{ text: string; items: AssistantItem[] } | null> {
  const normalized = query.toLowerCase();
  if (normalized.includes("trending")) {
    const result = await fetchTrendingRecommendations(5);
    return {
      text: "Here are the top trending products from the live catalog:",
      items: result.items.map((entry) => ({ kind: "product", title: entry.product.title, href: `/products/${entry.product.slug}`, summary: entry.reason.text })),
    };
  }
  if (normalized.includes("categor")) {
    const categories = await fetchDiscoveryCategories();
    return {
      text: "Here are the live marketplace categories:",
      items: categories.map((category) => ({ kind: "category", title: category.name, href: `/categories/${category.slug}`, summary: `${category.productCount} approved product(s)` })),
    };
  }
  if (isForYouQuery(normalized)) {
    const result = await fetchForYouRecommendations(5);
    return {
      text: "Here are personalized recommendations based on your live buyer signals:",
      items: result.items.map((entry) => ({ kind: "product", title: entry.product.title, href: `/products/${entry.product.slug}`, summary: entry.reason.text })),
    };
  }
  if (normalized.includes("explore") || normalized.includes("product")) {
    const data = await fetchPublicProducts({ limit: 5 });
    return {
      text: "Here are some live products from the catalog:",
      items: data.products.map((product) => ({ kind: "product", title: product.title, href: `/products/${product.slug}`, summary: product.summary })),
    };
  }
  return null;
}

export function AiAssistant() {
  const { user, loading: sessionLoading } = useSession();
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 0, role: "assistant", text: WELCOME_TEXT, items: [] },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const nextIdRef = useRef(1);
  const listRef = useRef<HTMLDivElement | null>(null);

  const isBuyer = !!user && user.role === "buyer" && user.status !== "blocked";
  const canChat = !sessionLoading && !!user && user.status !== "blocked";

  useEffect(() => {
    const node = listRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages]);

  const append = (message: ChatMessage) => setMessages((prev) => [...prev, message]);
  const update = (id: number, patch: Partial<ChatMessage>) => setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));

  const clearChat = () => {
    if (busy) return;
    setMessages([{ id: nextIdRef.current++, role: "assistant", text: WELCOME_TEXT, items: [] }]);
    setInput("");
  };

  const buildHistory = (all: ChatMessage[]): AssistantChatTurn[] =>
    all.filter((m) => !m.pending && !m.error && m.text.trim().length > 0).slice(-10).map((m) => ({ role: m.role, content: m.text }));

  const send = async (raw: string, options?: { appendUser?: boolean }) => {
    const query = raw.trim();
    const appendUser = options?.appendUser !== false;
    if (!query || busy) return;

    // "Your recommendations" must keep buyer guidance when user is not an eligible buyer.
    const explicitRecommendations = query.toLowerCase().trim() === "your recommendations";
    if (isForYouQuery(query) && !isBuyer && (!sessionLoading || explicitRecommendations)) {
      if (appendUser) append({ id: nextIdRef.current++, role: "user", text: query, items: [] });
      append({ id: nextIdRef.current++, role: "assistant", text: "Personalized recommendations are available for buyer accounts. Sign in with a buyer account to see them.", items: [] });
      setInput("");
      return;
    }

    // Preserve deterministic, grounded catalog actions (Phase 15) and add Gemini chat for free-form.
    let deterministic: { text: string; items: AssistantItem[] } | null = null;
    try {
      deterministic = await resolveCatalogQuery(query);
    } catch (error) {
      // For known intents, surface a friendly error in-chat.
      if (/\b(trending|categor(?:y|ies)|explore|products?|recommend(?:ation)?s?|for you)\b/.test(query.toLowerCase())) {
        if (appendUser) append({ id: nextIdRef.current++, role: "user", text: query, items: [] });
        append({ id: nextIdRef.current++, role: "assistant", text: toErrorMessage(error), items: [], error: true, query });
        setInput("");
        return;
      }
      deterministic = null;
    }

    // Known deterministic catalog intents (public / buyer as appropriate).
    if (deterministic) {
      const pendingId = nextIdRef.current++;
      if (appendUser) append({ id: nextIdRef.current++, role: "user", text: query, items: [] });
      append({ id: pendingId, role: "assistant", text: "Looking up live data...", items: [], pending: true, query });
      setInput("");
      setBusy(true);
      try {
        update(pendingId, { text: deterministic.text, items: deterministic.items, pending: false, error: false });
      } catch (error) {
        update(pendingId, { text: toErrorMessage(error), items: [], pending: false, error: true });
      } finally {
        setBusy(false);
      }
      return;
    }

    // Free-form question: use real Gemini chat when signed in; otherwise show guidance.
    if (!canChat) {
      if (appendUser) append({ id: nextIdRef.current++, role: "user", text: query, items: [] });
      append({ id: nextIdRef.current++, role: "assistant", text: GUIDANCE_TEXT, items: [] });
      setInput("");
      return;
    }

    const pendingId = nextIdRef.current++;
    const history = buildHistory(messages);
    if (appendUser) append({ id: nextIdRef.current++, role: "user", text: query, items: [] });
    append({ id: pendingId, role: "assistant", text: "Thinking...", items: [], pending: true, query });
    setInput("");
    setBusy(true);
    try {
      const result = await sendAssistantChat(query, history);
      update(pendingId, { text: result.reply, items: [], pending: false, error: false });
    } catch (error) {
      update(pendingId, { text: getAssistantErrorMessage(error), items: [], pending: false, error: true });
    } finally {
      setBusy(false);
    }
  };

  const retryLast = async () => {
    if (busy) return;
    const lastError = [...messages].reverse().find((m) => m.role === "assistant" && m.error);
    if (!lastError) return;
    const idx = messages.findIndex((m) => m.id === lastError.id);
    const prevUser = [...messages].slice(0, idx).reverse().find((m) => m.role === "user");
    if (!prevUser) return;
    setMessages((prev) => prev.filter((m) => m.id !== lastError.id));
    await send(prevUser.text, { appendUser: false });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void send(input);
  };

  return (
    <section aria-label="AI Assistant" className="mt-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl text-ink">Ask the assistant</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            AI-powered chat grounded in live PixelMart catalog data. It won&apos;t invent products, prices, or orders.
          </p>
        </div>
        <button
          type="button"
          onClick={clearChat}
          className="inline-flex min-h-9 items-center rounded-md border border-line px-3 text-xs font-medium text-ink transition-colors hover:bg-muted-surface disabled:opacity-50"
          disabled={busy || messages.length <= 1}
        >
          Clear chat
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {SUGGESTED_QUESTIONS.map((question) => (
          <button
            key={question}
            type="button"
            className="inline-flex min-h-9 items-center rounded-full border border-line bg-surface px-3 text-xs font-medium text-ink transition-colors hover:border-ink/40 disabled:opacity-50"
            onClick={() => void send(question)}
            disabled={busy}
          >
            {question}
          </button>
        ))}
      </div>

      <div ref={listRef} className="mt-6 flex max-h-[28rem] min-h-[14rem] flex-col gap-3 overflow-y-auto rounded-2xl border border-line bg-muted-surface/30 p-4" aria-live="polite" aria-label="Conversation">
        {messages.map((message) => (
          <div key={message.id} className={message.role === "user" ? "flex justify-end" : "flex justify-start"}>
            <div className={message.role === "user" ? "max-w-[85%] rounded-2xl bg-primary px-4 py-2 text-sm text-primary-foreground" : "max-w-[85%] rounded-2xl border border-line bg-surface px-4 py-2 text-sm text-ink"}>
              <p className="whitespace-pre-wrap">{message.text}</p>
              {message.items.length > 0 ? (
                <ul className="mt-2 flex flex-col gap-1">
                  {message.items.map((item) => (
                    <li key={item.href} className="text-sm">
                      <Link href={item.href} className="text-primary underline-offset-4 hover:underline">{item.title}</Link>
                      {item.summary ? <span className="ml-1 text-xs text-muted-foreground">— {item.summary}</span> : null}
                    </li>
                  ))}
                </ul>
              ) : null}
              {message.error ? (
                <button type="button" className="mt-2 inline-flex min-h-9 items-center rounded-md border border-line px-3 text-xs font-medium text-ink transition-colors hover:bg-muted-surface" onClick={() => void retryLast()} disabled={busy}>
                  Retry
                </button>
              ) : null}
            </div>
          </div>
        ))}
      </div>

      {!sessionLoading && !canChat ? (
        <p className="mt-3 text-sm text-muted-foreground">
          <Link href="/sign-in" className="text-primary underline-offset-4 hover:underline">Sign in</Link> to use AI chat. You can still use the suggested catalog lookups above.
        </p>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <label htmlFor="ai-assistant-input" className="sr-only">Ask the PixelMart assistant</label>
        <input
          id="ai-assistant-input"
          type="text"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Ask about trending products, categories, recommendations..."
          className="flex-1 rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-violet"
          maxLength={500}
          disabled={busy}
        />
        <button type="submit" className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:opacity-90 disabled:opacity-50" disabled={busy || input.trim().length === 0}>
          {busy ? "..." : "Ask"}
        </button>
      </form>
    </section>
  );
}
