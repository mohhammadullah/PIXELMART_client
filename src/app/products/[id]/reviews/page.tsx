"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { useSession } from "@/components/auth/session-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiFetch } from "@/lib/session";

interface ReviewDto {
  id: string;
  buyerId: string;
  sellerId: string;
  productId: string;
  rating: number;
  title: string;
  content: string;
  status: "approved" | "pending" | "rejected";
  createdAt: string;
}

export default function ProductReviewsPage() {
  const { user, loading } = useSession();
  const { id } = useParams();
  const router = useRouter();

  const [reviews, setReviews] = useState<ReviewDto[]>([]);
  const [rating, setRating] = useState<{ value: number; title: string; content: string }>({
    value: 5,
    title: "",
    content: "",
  });
  const [ratingSummary, setRatingSummary] = useState<{
    averageRating: number;
    totalReviews: number;
  } | null>(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(6);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [canReview, setCanReview] = useState<boolean | null>(null);

  const productIdParam = (id || "") as string;

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/sign-in");
      return;
    }
    if (user?.status === "blocked") {
      router.replace("/blocked");
      return;
    }
  }, [loading, user, router]);

  // Load rating summary and reviews
  useEffect(() => {
    if (!productIdParam) return;

    // Load rating summary
    apiFetch(`/api/buyer/products/${productIdParam}/rating`)
      .then((res) => {
        if (!res.ok) {
          setRatingSummary(null);
          return;
        }
        return res.json();
      })
      .then((data) => {
        const ratingData = data.ratingSummary ?? data;
        setRatingSummary(ratingData as {
          averageRating: number;
          totalReviews: number;
        });
        setRating((prev) => ({ ...prev, value: ratingData.averageRating || 5 }));
      })
      .catch(() => {
        setRatingSummary(null);
      });

    // Load reviews
    apiFetch(`/api/buyer/products/${productIdParam}/reviews?page=${page}&limit=${limit}`)
      .then((res) => {
        if (!res.ok) {
          setReviews([]);
          return;
        }
        return res.json();
      })
      .then((data) => {
        const reviewsData = data.reviews ?? data.items ?? [];
        setReviews(Array.isArray(reviewsData) ? reviewsData : []);
      })
      .catch(() => {
        setReviews([]);
      })
      .finally(() => {
        setBusy(false);
      });
  }, [productIdParam, page, limit]);

  // Check if user can review this product
  useEffect(() => {
    if (!productIdParam || !user) return;

    apiFetch(`/api/buyer/products/${productIdParam}/reviews`, {
      method: "HEAD",
    })
      .then(() => {
        setCanReview(true);
      })
      .catch(() => {
        setCanReview(false);
      });
  }, [productIdParam, user]);

  // Submit review
  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!productIdParam || !user) return;
      setBusy(true);
      setError(null);
      setMessage(null);

      try {
        const res = await apiFetch(
          `/api/buyer/products/${productIdParam}/reviews`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              rating: rating.value,
              title: rating.title,
              content: rating.content,
            }),
          },
        );

        const data = (await res.json()) as { error?: string; review?: ReviewDto };
        if (!res.ok) {
          setError(data.error ?? "Failed to submit review.");
          setBusy(false);
          return;
        }

        setMessage("Review submitted successfully!");
        setBusy(false);
        setRating({ value: 5, title: "", content: "" });
        setReviews((prev) => {
              const newReview: ReviewDto = {
                id: data.review?.id ?? "new",
                buyerId: user.id,
                sellerId: user.id,
                productId: productIdParam,
                rating: rating.value,
                title: rating.title,
                content: rating.content,
                status: "approved" as const,
                createdAt: new Date().toISOString(),
              };
              return [newReview, ...prev];
            });
        setTimeout(() => router.refresh(), 1000);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to submit review.",
        );
        setBusy(false);
      }
    },
    [productIdParam, user, rating.value, rating.title, rating.content],
  );

  if (loading) {
    return (
      <div className="page-shell py-16">
        <div className="h-5 w-40 animate-pulse rounded bg-muted-surface" />
        <div className="mt-6 h-10 w-72 animate-pulse rounded bg-muted-surface" />
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <div className="h-44 animate-pulse rounded-xl bg-muted-surface" />
          <div className="h-44 animate-pulse rounded-xl bg-muted-surface" />
        </div>
      </div>
    );
  }

  if (!user) return null;

  if (user.status === "blocked") {
    return (
      <div className="page-shell py-16">
        <div className="max-w-md">
          <p className="eyebrow">Account blocked</p>
          <h1 className="mt-4 text-title">Your account is blocked</h1>
          <p className="mt-3 max-w-prose text-sm text-muted-foreground">
            This account has been blocked by an administrator. Please contact support if you
            believe this is in error.
          </p>
          <div className="mt-8">
            <Button asChild variant="outline">
              <Link href="/sign-in">Sign in with another account</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!productIdParam) {
    return (
      <div className="page-shell py-16">
        <h1 className="mt-4 text-title">Product detail</h1>
        <p className="mt-4 text-muted-foreground">
          Product ID not specified.
        </p>
      </div>
    );
  }

  // Determine if user already reviewed this product
  const alreadyReviewed = reviews.some(
    (r) => r.buyerId === user.id,
  );

  // Determine if user can review
  const isSeller = user.role === "seller";
  const isBuyer = user.role === "buyer";

  if (isSeller) {
    return (
      <div className="page-shell py-16">
        <h1 className="mt-4 text-title">Product reviews</h1>
        <p
          role="alert"
          className="mt-6 rounded-md border border-destructive/40 px-3 py-2 text-sm text-danger-brand"
        >
          Sellers cannot review their own product.
        </p>
        <Button
          variant="outline"
          onClick={() => router.push("/")}
        >
          Browse products
        </Button>
      </div>
    );
  }

  if (isBuyer && alreadyReviewed && canReview !== false) {
    return (
      <div className="page-shell py-16">
        <h1 className="mt-4 text-title">Product reviews</h1>
        <p className="mt-6 text-sm text-muted-foreground">
          You have already reviewed this product. Only one review per buyer per product is
          allowed.
        </p>
        <Button
          variant="outline"
          onClick={() => router.push("/")}
        >
          Browse products
        </Button>
      </div>
    );
  }

  return (
    <div className="page-shell py-16">
      <div className="mb-8">
        <p className="eyebrow">Product feedback</p>
        <h1 className="mt-4 text-title">Product reviews</h1>
        {ratingSummary && ratingSummary.totalReviews > 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            {ratingSummary.averageRating.toFixed(1)} out of 5 · {ratingSummary.totalReviews}{" "}
            review{ratingSummary.totalReviews === 1 ? "" : "s"}
          </p>
        ) : null}
      </div>

      {isBuyer && canReview !== false && !alreadyReviewed && (
        <Card className="mb-8 max-w-2xl">
          <CardHeader>
            <CardTitle>Write a review</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              <fieldset>
                <legend className="text-sm font-medium">Your rating</legend>
                <div className="mt-2 flex gap-1" role="radiogroup" aria-label="Rating">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={rating.value === value}
                      aria-label={`${value} star${value === 1 ? "" : "s"}`}
                      onClick={() => setRating((prev) => ({ ...prev, value }))}
                      className={`size-10 rounded-md text-xl transition-colors ${
                        value <= rating.value
                          ? "bg-primary/15 text-primary"
                          : "bg-muted-surface text-muted-foreground hover:text-ink"
                      }`}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </fieldset>

              <div className="flex flex-col gap-2">
                <label htmlFor="review-title" className="text-sm font-medium">
                  Title
                </label>
                <Input
                  id="review-title"
                  required
                  maxLength={120}
                  value={rating.title}
                  onChange={(event) =>
                    setRating((prev) => ({ ...prev, title: event.target.value }))
                  }
                  placeholder="Sum up your experience"
                />
              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor="review-content" className="text-sm font-medium">
                  Your review
                </label>
                <textarea
                  id="review-content"
                  required
                  minLength={10}
                  maxLength={2000}
                  rows={5}
                  value={rating.content}
                  onChange={(event) =>
                    setRating((prev) => ({ ...prev, content: event.target.value }))
                  }
                  placeholder="What did you like? How could it be improved?"
                  className="flex w-full rounded-md border border-input bg-surface px-3 py-2 text-ink placeholder:text-muted-foreground transition-colors"
                />
              </div>

              {error ? (
                <p role="alert" className="rounded-md border border-destructive/40 px-3 py-2 text-sm text-danger-brand">
                  {error}
                </p>
              ) : null}
              {message ? (
                <p role="status" className="rounded-md border border-mint/40 px-3 py-2 text-sm text-muted-foreground">
                  {message}
                </p>
              ) : null}

              <Button type="submit" disabled={busy || !canReview}>
                {busy ? "Submitting…" : "Submit review"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {isBuyer && (alreadyReviewed || canReview === false) && (
        <Card className="mb-8 max-w-2xl">
          <CardContent className="py-6">
            <p className="text-sm text-muted-foreground">
              {alreadyReviewed
                ? "You have already reviewed this product. Only one review per buyer per product is allowed."
                : "Reviews can only be written by buyers who have purchased this product."}
            </p>
          </CardContent>
        </Card>
      )}

      <div>
        <h2 className="text-xl text-ink">Buyer reviews</h2>
        {reviews.length === 0 ? (
          <Card className="mt-4">
            <CardContent className="py-10 text-center">
              <p className="font-display text-lg text-ink">No reviews yet</p>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                Be the first to review this product after making a purchase.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="mt-4 divide-y divide-line">
            {reviews.map((review) => (
              <div key={review.id} className="flex items-start gap-4 py-5">
                <div
                  aria-label={`${review.rating} out of 5 stars`}
                  className="shrink-0 text-primary"
                >
                  {"★".repeat(review.rating)}
                  <span className="text-muted-foreground">
                    {"★".repeat(5 - review.rating)}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-ink">{review.title ?? "No title"}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {review.content ?? "No content"}
                  </p>
                </div>
                <div className="shrink-0 text-right text-xs text-muted-foreground">
                  {new Date(review.createdAt).toLocaleDateString()}
                  {review.buyerId === user?.id ? " (your review)" : ""}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}