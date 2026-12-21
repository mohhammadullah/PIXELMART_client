"use client";

import { type FormEvent, useRef, useState } from "react";

import Link from "next/link";

import { useSession } from "@/components/auth/session-provider";
import {
  RecommendationRequestError,
  fetchDiscoveryCategories,
  fetchForYouRecommendations,
  fetchTrendingRecommendations,
  getRecommendationErrorMessage,
} from "@/lib/recommendations";
import { fetchPublicProducts } from "@/lib/products";

type AssistantItem = {
  kind: "product" | "category";
  title: string;
  href: string;
  summary?: string;
};

type ChatMessage = {
  id: number;
  role: "user" | "assistant";
  pending: boolean;
  error: boolean;
  text: string;
  items: AssistantItem[];
  query?: string;
};

const SUGGESTED_QUESTIONS = [
  "Trending products",
  "Browse categories",
  "Your recommendations",
  "Explore products",
];

const FALLBACK_TEXT =
  "I can look up trending products, browse categories, your personalized recommendations, or explore products. Try one of the suggested questions.";

function toErrorMessage(error: unknown): string {
  if (error instanceof RecommendationRequestError) {
    return getRecommendationErrorMessage(error);
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return "Could not load data right now. Please try again.";
}

function isForYouQuery(query: string): boolean {
  const normalized = query.toLowerCase();
  return normalized.includes("recommend") || normalized.includes("for you") || normalized.includes("your");
}

type ResolvedQuery = {
  text: string;
  items: AssistantItem[];
};

/**
 * Resolves a question against real PixelMart backend endpoints only.
 * Unknown questions return guidance, never invented data.
 */
async function resolveQuery(query: string): Promise<ResolvedQuery> {
  const normalized = query.toLowerCase();

  if (normalized.includes("trending")) {
    const result = await fetchTrendingRecommendations(5);
    return {
      text: "Here are the top trending products from the live catalog:",
      items: result.items.map((entry) => ({
        kind: "product",
        title: entry.product.title,
        href: `/products/${entry.product.slug}`,
        summary: entry.reason.text,
      })),
    };
  }

  if (normalized.includes("categor")) {
    const categories = await fetchDiscoveryCategories();
    return {
      text: "Here are the live marketplace categories:",
      items: categories.map((category) => ({
        kind: "category",
        title: category.name,
        href: `/categories/${category.slug}`,
        summary: `${category.productCount} approved product(s)`,
      })),
    };
  }

  if (isForYouQuery(normalized)) {
    const result = await fetchForYouRecommendations(5);
    return {
      text: "Here are personalized recommendations based on your live buyer signals:",
      items: result.items.map((entry) => ({
        kind: "product",
        title: entry.product.title,
        href: `/products/${entry.product.slug}`,
        summary: entry.reason.text,
      })),
    };
  }

  if (normalized.includes("explore") || normalized.includes("product")) {
    const data = await fetchPublicProducts({ limit: 5 });
    return {
      text: "Here are some live products from the catalog:",
      items: data.products.map((product) => ({
        kind: "product",
        title: product.title,
        href: `/products/${product.slug}`,
        summary: product.summary,
      })),
    };
  }

  return { text: FALLBACK_TEXT, items: [] };
}

export function AiAssistant() {
  const { user, loading: sessionLoading } = useSession();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const nextIdRef = useRef(0);
  const busyRef = useRef(false);

  const appendMessage = (message: ChatMessage) => {
    setMessages((prev) => [...prev, message]);
  };

  const updateMessage = (id: number, patch: Partial<ChatMessage>) => {
    setMessages((prev) => prev.map((message) => (message.id === id ? { ...message, ...patch } : message)));
  };

  const send = async (raw: string) => {
    const query = raw.trim();
    if (!query || busyRef.current) return;

    // Personalized recommendations require an active buyer session; the
    // session itself decides, never the client-side guess alone.
    if (
      isForYouQuery(query) &&
      !sessionLoading &&
      !(user && user.role === "buyer" && user.status !== "blocked")
    ) {
      appendMessage({
        id: nextIdRef.current++,
        role: "user",
        pending: false,
        error: false,
        text: query,
        items: [],
      });
      appendMessage({
        id: nextIdRef.current++,
        role: "assistant",
        pending: false,
        error: false,
        text: "Personalized recommendations are available for buyer accounts. Sign in with a buyer account to see them.",
        items: [],
      });
      return;
    }

    const userId = nextIdRef.current++;
    const assistantId = nextIdRef.current++;
    appendMessage({
      id: userId,
      role: "user",
      pending: false,
      error: false,
      text: query,
      items: [],
    });
    appendMessage({
      id: assistantId,
      role: "assistant",
      pending: true,
      error: false,
      text: "Looking up live data...",
      items: [],
      query,
    });

    busyRef.current = true;
    try {
      const result = await resolveQuery(query);
      updateMessage(assistantId, { pending: false, text: result.text, items: result.items, error: false });
    } catch (error) {
      updateMessage(assistantId, {
        pending: false,
        error: true,
        text: toErrorMessage(error),
        items: [],
      });
    } finally {
      busyRef.current = false;
    }
  };

  const retryMessage = async (message: ChatMessage) => {
    if (message.pending || !message.query) return;
    updateMessage(message.id, { pending: true, error: false, text: "Looking up live data...", items: [] });
    try {
      const result = await resolveQuery(message.query);
      updateMessage(message.id, { pending: false, text: result.text, items: result.items, error: false });
    } catch (error) {
      updateMessage(message.id, { pending: false, error: true, text: toErrorMessage(error), items: [] });
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void send(input);
  };

  return (
    <section aria-label="AI Assistant" className="mt-8">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl text-ink">Ask the assistant</h2>
        <p className="text-sm text-muted-foreground">
          Answers are grounded in live PixelMart catalog data.
        </p>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {SUGGESTED_QUESTIONS.map((question) => (
          <button
            key={question}
            type="button"
            className="inline-flex min-h-9 items-center rounded-full border border-line bg-surface px-3 text-xs font-medium text-ink transition-colors hover:border-ink/40"
            onClick={() => void send(question)}
          >
            {question}
          </button>
        ))}
      </div>

      <div className="mt-6 flex flex-col gap-3" aria-live="polite">
        {messages.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Ask a question or pick a suggested question to search the live catalog.
          </p>
        ) : null}
        {messages.map((message) => (
          <div key={message.id} className={message.role === "user" ? "flex justify-end" : "flex justify-start"}>
            <div
              className={
                message.role === "user"
                  ? "max-w-[85%] rounded-2xl bg-primary px-4 py-2 text-sm text-primary-foreground"
                  : "max-w-[85%] rounded-2xl border border-line bg-surface px-4 py-2 text-sm text-ink"
              }
            >
              <p>{message.text}</p>
              {message.items.length > 0 ? (
                <ul className="mt-2 flex flex-col gap-1">
                  {message.items.map((item) => (
                    <li key={item.href} className="text-sm">
                      <Link href={item.href} className="text-primary underline-offset-4 hover:underline">
                        {item.title}
                      </Link>
                      {item.summary ? <span className="ml-1 text-xs text-muted-foreground">— {item.summary}</span> : null}
                    </li>
                  ))}
                </ul>
              ) : null}
              {message.error ? (
                <button
                  type="button"
                  className="mt-2 inline-flex min-h-9 items-center rounded-md border border-line px-3 text-xs font-medium text-ink transition-colors hover:bg-muted-surface"
                  onClick={() => void retryMessage(message)}
                >
                  Retry
                </button>
              ) : null}
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-2 sm:flex-row">
        <label htmlFor="ai-assistant-input" className="sr-only">
          Ask the PixelMart assistant
        </label>
        <input
          id="ai-assistant-input"
          type="text"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Ask about trending products, categories, recommendations…"
          className="flex-1 rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-violet"
        />
        <button
          type="submit"
          className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:opacity-90"
        >
          Ask
        </button>
      </form>
    </section>
  );
}
