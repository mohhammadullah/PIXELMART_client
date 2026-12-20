"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { RecommendationSection } from "@/components/products/recommendation-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  clampRecommendationLimit,
  fetchTrendingRecommendations,
  getRecommendationErrorMessage,
  type RecommendationResult,
} from "@/lib/recommendations";

type TrendingRequestState =
  | { key: string; status: "success"; result: RecommendationResult }
  | { key: string; status: "error"; message: string };

type TrendingRecommendationsProps = {
  limit?: number;
};

/**
 * Public trending products from GET /api/recommendations/trending.
 * Rankings come from approved catalog data only and are never personalized.
 */
export function TrendingRecommendations({ limit = 6 }: TrendingRecommendationsProps) {
  const safeLimit = clampRecommendationLimit(limit);
  const [nonce, setNonce] = useState(0);
  const [requestState, setRequestState] = useState<TrendingRequestState | null>(null);
  const requestKey = `trending:${safeLimit}:${nonce}`;

  useEffect(() => {
    let active = true;
    fetchTrendingRecommendations(safeLimit).then(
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
  }, [requestKey, safeLimit]);

  const current = requestState?.key === requestKey ? requestState : null;
  const result = current?.status === "success" ? current.result : null;
  const loading = current === null;
  const error = current?.status === "error" ? current.message : null;

  return (
    <RecommendationSection
      id="trending-recommendations"
      title="Trending now"
      description="Popular approved products, ranked by actual sales counts and ratings. Never personalized."
      badge={result ? <Badge variant="outline">Catalog-wide</Badge> : undefined}
      items={result?.items ?? []}
      loading={loading}
      error={error}
      onRetry={() => setNonce((value) => value + 1)}
      emptyTitle="No trending products yet"
      emptyMessage="Approved products will appear here once sellers publish listings and admins approve them."
      emptyAction={
        <Button asChild variant="outline">
          <Link href="/explore">Explore the catalog</Link>
        </Button>
      }
    />
  );
}
