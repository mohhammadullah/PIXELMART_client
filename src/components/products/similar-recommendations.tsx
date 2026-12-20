"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { RecommendationSection } from "@/components/products/recommendation-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  clampRecommendationLimit,
  fetchSimilarRecommendations,
  getRecommendationErrorMessage,
  type SimilarRecommendationResult,
} from "@/lib/recommendations";

type SimilarRequestState =
  | { key: string; status: "success"; result: SimilarRecommendationResult }
  | { key: string; status: "error"; message: string };

type SimilarRecommendationsProps = {
  productId: string;
  categoryName?: string | null;
  limit?: number;
  relatedLimit?: number;
};

/**
 * Public product-detail recommendations: similar approved products plus
 * same-category related products, both returned by one server request.
 * Non-personalized; never claims the viewer's history influenced the picks.
 */
export function SimilarRecommendations({
  productId,
  categoryName,
  limit = 3,
  relatedLimit = 3,
}: SimilarRecommendationsProps) {
  const safeLimit = clampRecommendationLimit(limit);
  const safeRelatedLimit = clampRecommendationLimit(relatedLimit);
  const [nonce, setNonce] = useState(0);
  const [requestState, setRequestState] = useState<SimilarRequestState | null>(null);
  const requestKey = `similar:${productId}:${safeLimit}:${safeRelatedLimit}:${nonce}`;

  useEffect(() => {
    let active = true;
    fetchSimilarRecommendations(productId, safeLimit, safeRelatedLimit).then(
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
  }, [requestKey, productId, safeLimit, safeRelatedLimit]);

  const current = requestState?.key === requestKey ? requestState : null;
  const result = current?.status === "success" ? current.result : null;
  const loading = current === null;
  const error = current?.status === "error" ? current.message : null;
  const items = result?.items ?? [];
  const related = result?.related ?? [];
  const hasRelated = related.length > 0;
  const retry = () => setNonce((value) => value + 1);

  return (
    <div className="mt-16 flex flex-col gap-14 border-t border-line pt-12">
      <RecommendationSection
        id="similar-products"
        title="Similar products"
        description="Other approved products matched by category, tags, description, and price."
        badge={
          result?.strategy === "ai" ? (
            <Badge variant="default">AI-assisted ranking</Badge>
          ) : undefined
        }
        items={items}
        loading={loading}
        error={error}
        onRetry={retry}
        emptyTitle="No similar products yet"
        emptyMessage={
          hasRelated
            ? "No close matches yet — the related picks from the same category are shown below."
            : "We couldn't find other approved products close to this one yet. Explore the full catalog for more digital goods."
        }
        emptyAction={
          !loading && !error ? (
            <Button asChild variant="outline">
              <Link href="/explore">Explore the catalog</Link>
            </Button>
          ) : undefined
        }
      />

      {!loading && !error && hasRelated ? (
        <RecommendationSection
          id="related-products"
          title={categoryName ? `More in ${categoryName}` : "Related products"}
          description={
            categoryName
              ? `Related approved products in the same category — ${categoryName}.`
              : "Related approved products in the same category."
          }
          badge={<Badge variant="outline">Same category</Badge>}
          items={related}
          loading={false}
          error={null}
        />
      ) : null}
    </div>
  );
}
