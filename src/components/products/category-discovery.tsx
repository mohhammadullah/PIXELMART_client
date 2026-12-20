"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  clampRecommendationLimit,
  fetchDiscoveryCategories,
  getRecommendationErrorMessage,
  type DiscoveryCategory,
} from "@/lib/recommendations";

type CategoriesRequestState =
  | { key: string; status: "success"; categories: DiscoveryCategory[] }
  | { key: string; status: "error"; message: string };

/**
 * Category discovery for the homepage. Reads live categories and approved
 * product counts from GET /api/categories; never invents categories or counts.
 */
export function CategoryDiscovery({ limit = 6 }: { limit?: number }) {
  const safeLimit = clampRecommendationLimit(limit);
  const [nonce, setNonce] = useState(0);
  const [requestState, setRequestState] = useState<CategoriesRequestState | null>(null);
  const requestKey = `categories:${safeLimit}:${nonce}`;
  const headingId = "category-discovery-heading";

  useEffect(() => {
    let active = true;
    fetchDiscoveryCategories().then(
      (categories) => {
        if (active) setRequestState({ key: requestKey, status: "success", categories });
      },
      (error: unknown) => {
        if (active) {
          setRequestState({
            key: requestKey,
            status: "error",
            message: getRecommendationErrorMessage(error),
          });
        }
      },
    );
    return () => {
      active = false;
    };
  }, [requestKey]);

  const current = requestState?.key === requestKey ? requestState : null;
  const categories = current?.status === "success" ? current.categories.slice(0, safeLimit) : [];
  const loading = current === null;
  const error = current?.status === "error" ? current.message : null;

  return (
    <section
      aria-labelledby={headingId}
      aria-busy={loading ? "true" : undefined}
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id={headingId} className="text-2xl text-ink sm:text-3xl">
            Browse by category
          </h2>
          <p className="measure mt-2 text-sm text-muted-foreground">
            Explore approved products organized by craft, from UI kits to developer tools.
          </p>
        </div>
        <Link
          href="/explore"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          View all products
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>

      {error ? (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-destructive/40 bg-surface p-6"
        >
          <p className="text-sm text-danger-brand">{error}</p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => setNonce((value) => value + 1)}
          >
            Retry
          </Button>
        </div>
      ) : loading ? (
        <div role="status" aria-live="polite" className="mt-6">
          <span className="sr-only">Loading categories…</span>
          <div aria-hidden="true" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="h-40 animate-pulse rounded-xl border border-line bg-muted-surface"
              />
            ))}
          </div>
        </div>
      ) : categories.length === 0 ? (
        <div className="mt-6 rounded-xl border border-line bg-surface p-8 text-center sm:p-10">
          <h3 className="font-display text-xl text-ink">No categories to browse yet</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Categories appear here as soon as the catalog taxonomy is available.
          </p>
          <div className="mt-6">
            <Button asChild variant="outline">
              <Link href="/explore">Explore the catalog</Link>
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/categories/${category.slug}`}
              className="group flex h-full flex-col justify-between gap-4 rounded-xl border border-line bg-surface p-5 transition-colors hover:border-ink/30"
            >
              <div>
                <h3 className="font-display text-xl text-ink">{category.name}</h3>
                <p className="mt-2 text-sm text-muted-foreground line-clamp-3">
                  {category.description}
                </p>
              </div>
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="font-mono tabular-nums text-muted-foreground">
                  {category.productCount} approved product{category.productCount === 1 ? "" : "s"}
                </span>
                <ArrowRight
                  aria-hidden="true"
                  className="size-4 text-primary transition-transform group-hover:translate-x-0.5"
                />
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
