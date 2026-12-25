"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { API_URL } from "@/lib/products";

type PublicReview = {
  id: string;
  rating: number;
  title: string;
  content: string;
  reviewerName: string;
  productTitle: string;
  productSlug: string | null;
};

/** Dynamically displays genuine approved reviews (never fabricated). */
export function CustomerReviews() {
  const [reviews, setReviews] = useState<PublicReview[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`${API_URL}/api/reviews`, {
      cache: "no-store",
      headers: { Accept: "application/json" },
    })
      .then((res) => (res.ok ? res.json() : { reviews: [] }))
      .then((data: { reviews?: PublicReview[] }) => {
        if (!active) return;
        setReviews(Array.isArray(data.reviews) ? data.reviews.slice(0, 4) : []);
      })
      .catch(() => {
        if (active) setReviews([]);
      })
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  if (!loaded || reviews.length === 0) {
    return (
      <div className="mt-8 rounded-xl border border-line bg-surface p-8 text-center">
        <p className="font-display text-lg text-ink">Verified customer reviews</p>
        <p className="mx-auto mt-2 max-w-lg text-sm text-muted-foreground">
          Reviews appear here once verified buyers share feedback on their purchased products.
          PixelMart only publishes reviews tied to a confirmed paid order.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
      {reviews.map((review) => (
        <article
          key={review.id}
          className="flex flex-col rounded-xl border border-line bg-surface p-5"
        >
          <p className="text-sm font-semibold text-amber" aria-label={`${review.rating} out of 5 stars`}>
            {"★".repeat(Math.max(1, Math.min(5, review.rating)))}
            {"☆".repeat(5 - Math.max(1, Math.min(5, review.rating)))}
          </p>
          <h3 className="mt-3 font-display text-base text-ink">{review.title}</h3>
          <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
            {review.content}
          </p>
          <div className="mt-4 border-t border-line pt-3 text-xs text-muted-foreground">
            <p className="font-medium text-ink">{review.reviewerName}</p>
            {review.productSlug ? (
              <Link
                href={`/products/${review.productSlug}`}
                className="mt-1 inline-block underline underline-offset-4 hover:text-ink"
              >
                {review.productTitle}
              </Link>
            ) : (
              <p className="mt-1">{review.productTitle}</p>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
