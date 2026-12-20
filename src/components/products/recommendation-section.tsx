"use client";

import type { ReactNode } from "react";
import { Sparkles } from "lucide-react";

import { ProductCard } from "@/components/products/product-card";
import { Button } from "@/components/ui/button";
import type { RecommendationItem } from "@/lib/recommendations";

type RecommendationSectionProps = {
  /** Prefix for DOM ids so multiple sections on one page stay unique. */
  id: string;
  title: string;
  description?: ReactNode;
  badge?: ReactNode;
  /** Extra controls or category chips rendered under the description. */
  headerExtra?: ReactNode;
  items: RecommendationItem[];
  loading: boolean;
  error: string | null;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyMessage?: string;
  emptyAction?: ReactNode;
  headingLevel?: "h2" | "h3";
  className?: string;
};

/**
 * Shared presentation for recommendation surfaces: accessible region heading,
 * truthful per-item explanation, loading skeletons, error + retry, and a
 * clear empty state. Product cards are the same component used in the catalog.
 */
export function RecommendationSection({
  id,
  title,
  description,
  badge,
  headerExtra,
  items,
  loading,
  error,
  onRetry,
  emptyTitle = "Nothing to recommend yet",
  emptyMessage = "Check back once more approved products are available.",
  emptyAction,
  headingLevel = "h2",
  className,
}: RecommendationSectionProps) {
  const headingId = `${id}-heading`;
  const Heading = headingLevel;

  return (
    <section
      aria-labelledby={headingId}
      aria-busy={loading ? "true" : undefined}
      className={className}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <Heading id={headingId} className="text-2xl text-ink sm:text-3xl">
              {title}
            </Heading>
            {!loading && !error && badge ? badge : null}
          </div>
          {description ? (
            <div className="measure mt-2 text-sm text-muted-foreground">{description}</div>
          ) : null}
          {!loading && !error && headerExtra ? <div className="mt-3">{headerExtra}</div> : null}
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-destructive/40 bg-surface p-6"
        >
          <p className="text-sm text-danger-brand">{error}</p>
          {onRetry ? (
            <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
              Retry
            </Button>
          ) : null}
        </div>
      ) : loading ? (
        <div role="status" aria-live="polite" className="mt-6">
          <span className="sr-only">Loading {title}…</span>
          <div aria-hidden="true" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="h-80 animate-pulse rounded-xl border border-line bg-muted-surface"
              />
            ))}
          </div>
        </div>
      ) : items.length === 0 ? (
        <div className="mt-6 rounded-xl border border-line bg-surface p-8 text-center sm:p-10">
          <h3 className="font-display text-xl text-ink">{emptyTitle}</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{emptyMessage}</p>
          {emptyAction ? (
            <div className="mt-6 flex flex-wrap justify-center gap-3">{emptyAction}</div>
          ) : null}
        </div>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <article key={item.product.id} className="flex h-full flex-col gap-2">
              <div className="flex-1">
                <ProductCard product={item.product} />
              </div>
              <p
                data-reason-code={item.reason.code}
                className="flex items-start gap-1.5 px-1 text-xs leading-relaxed text-muted-foreground"
              >
                <Sparkles
                  aria-hidden="true"
                  className="mt-0.5 size-3.5 shrink-0 text-primary"
                />
                <span>{item.reason.text}</span>
              </p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
