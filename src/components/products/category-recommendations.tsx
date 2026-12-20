"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { RecommendationSection } from "@/components/products/recommendation-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  clampRecommendationLimit,
  fetchCategoryRecommendations,
  getRecommendationErrorMessage,
  type RecommendationResult,
} from "@/lib/recommendations";

type CategoryRequestState =
  | { key: string; status: "success"; result: RecommendationResult }
  | { key: string; status: "error"; message: string };

type CategoryRecommendationsProps = {
  slug: string;
  categoryName: string;
  limit?: number;
};

/**
 * Public category-based recommendations from GET /api/recommendations/categories/:slug.
 * Approved products only, with truthful reasons supplied by the server.
 */
export function CategoryRecommendations({
  slug,
  categoryName,
  limit = 6,
}: CategoryRecommendationsProps) {
  const safeLimit = clampRecommendationLimit(limit);
  const [nonce, setNonce] = useState(0);
  const [requestState, setRequestState] = useState<CategoryRequestState | null>(null);
  const requestKey = `category:${slug}:${safeLimit}:${nonce}`;

  useEffect(() => {
    let active = true;
    fetchCategoryRecommendations(slug, safeLimit).then(
      (result) => {
        if (active) setRequestState({ key: requestKey, status: "success", result });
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
  }, [requestKey, slug, safeLimit]);

  const current = requestState?.key === requestKey ? requestState : null;
  const result = current?.status === "success" ? current.result : null;
  const loading = current === null;
  const error = current?.status === "error" ? current.message : null;

  return (
    <RecommendationSection
      id="category-recommendations"
      title={`Recommended in ${categoryName}`}
      description="Category picks from approved listings, ranked by relevance and catalog signals."
      badge={
        result ? (
          result.strategy === "ai" ? (
            <Badge variant="default">AI-assisted ranking</Badge>
          ) : (
            <Badge variant="outline">Category picks</Badge>
          )
        ) : undefined
      }
      items={result?.items ?? []}
      loading={loading}
      error={error}
      onRetry={() => setNonce((value) => value + 1)}
      emptyTitle={`No recommendations in ${categoryName} yet`}
      emptyMessage="Approved products in this category will appear here as soon as they are published."
      emptyAction={
        <Button asChild variant="outline">
          <Link href="/explore">Explore the catalog</Link>
        </Button>
      }
    />
  );
}
