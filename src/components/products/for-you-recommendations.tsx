"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";

import { useSession } from "@/components/auth/session-provider";
import { RecommendationSection } from "@/components/products/recommendation-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  clampRecommendationLimit,
  fetchForYouRecommendations,
  getRecommendationErrorMessage,
  type RecommendationResult,
} from "@/lib/recommendations";

type ForYouRequestState =
  | { key: string; status: "success"; result: RecommendationResult }
  | { key: string; status: "error"; message: string };

type ForYouRecommendationsProps = {
  /** Homepage shows one section; the buyer dashboard shows recent-category chips and onboarding links. */
  variant: "home" | "dashboard";
  limit?: number;
};

/**
 * Buyer-only personalized recommendations backed by GET /api/recommendations/for-you.
 * Never calls the personalized endpoint for visitors or non-buyer roles, and
 * never labels popular candidates as personalized when the server reports
 * `personalized: false` (cold start).
 */
export function ForYouRecommendations({ variant, limit = 6 }: ForYouRecommendationsProps) {
  const { user, loading: sessionLoading } = useSession();
  const [nonce, setNonce] = useState(0);
  const [requestState, setRequestState] = useState<ForYouRequestState | null>(null);

  const safeLimit = clampRecommendationLimit(limit);
  const userId = user?.id ?? null;
  const userRole = user?.role ?? null;
  const userStatus = user?.status ?? null;
  const isBuyer = userId !== null && userRole === "buyer" && userStatus !== "blocked";
  const requestKey =
    isBuyer && !sessionLoading ? `for-you:${userId}:${safeLimit}:${nonce}` : null;

  useEffect(() => {
    if (!requestKey) return;
    let active = true;
    fetchForYouRecommendations(safeLimit).then(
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

  // Stale responses from a previous account or request are ignored by key.
  const current = requestKey !== null && requestState?.key === requestKey ? requestState : null;
  const result = current?.status === "success" ? current.result : null;
  const loading = sessionLoading || (requestKey !== null && current === null);
  const error = current?.status === "error" ? current.message : null;
  const retry = () => setNonce((value) => value + 1);

  if (!sessionLoading && !isBuyer) {
    if (variant === "home") {
      return null;
    }
    if (userStatus === "blocked") {
      return (
        <RecommendationSection
          id={`for-you-${variant}`}
          title="Recommended for you"
          items={[]}
          loading={false}
          error={null}
          emptyTitle="Recommendations are unavailable for blocked accounts"
          emptyMessage="Contact support if you believe your account was blocked in error."
          emptyAction={
            <Button asChild variant="outline">
              <Link href="/sign-in">Sign in with another account</Link>
            </Button>
          }
        />
      );
    }

    if (userRole !== null) {
      return (
        <RecommendationSection
          id={`for-you-${variant}`}
          title="Recommended for you"
          items={[]}
          loading={false}
          error={null}
          emptyTitle="Personalized picks are for buyer accounts"
          emptyMessage={`You're signed in as a ${userRole}. Switch to a buyer account to see recommendations shaped by paid purchases and wishlist activity.`}
          emptyAction={
            <Button asChild variant="outline">
              <Link href="/explore">Explore the catalog</Link>
            </Button>
          }
        />
      );
    }

    return (
      <RecommendationSection
        id={`for-you-${variant}`}
        title="Recommended for you"
        items={[]}
        loading={false}
        error={null}
        emptyTitle="Sign in for personalized picks"
        emptyMessage="Recommended for you is shaped by your paid purchases and wishlist once you sign in as a buyer. Trending products and categories are open to everyone below."
        emptyAction={
          <>
            <Button asChild>
              <Link href="/sign-in">Sign in</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/sign-up">Create buyer account</Link>
            </Button>
          </>
        }
      />
    );
  }

  const personalized = result?.personalized === true;
  const signalCategories = result?.signalCategories ?? [];

  let description: React.ReactNode;
  if (result) {
    description = personalized
      ? "Based on your paid purchases and wishlist activity in your recent categories."
      : "No category or tag signals from your purchases or wishlist yet, so these are popular picks from the approved catalog.";
  }

  const badge = result ? (
    personalized ? (
      <Badge variant="success" className="gap-1">
        <Sparkles aria-hidden="true" className="size-3" />
        Personalized
      </Badge>
    ) : (
      <Badge variant="outline">Popular picks</Badge>
    )
  ) : undefined;

  const headerExtra = result ? (
    personalized && signalCategories.length > 0 ? (
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-muted-foreground">Your recent categories</span>
        {signalCategories.map((category) => (
          <Link
            key={category.slug}
            href={`/categories/${category.slug}`}
            className="inline-flex min-h-9 items-center rounded-full border border-line bg-surface px-3 text-xs font-medium text-ink transition-colors hover:border-ink/40"
          >
            <span className="sr-only">Recent category: </span>
            {category.name}
          </Link>
        ))}
      </div>
    ) : !personalized && variant === "dashboard" ? (
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-medium">
        <Link href="/explore" className="inline-flex min-h-9 items-center text-primary underline-offset-4 hover:underline">
          Explore the catalog
        </Link>
        <Link href="/account/wishlist" className="inline-flex min-h-9 items-center text-primary underline-offset-4 hover:underline">
          Build your wishlist
        </Link>
      </div>
    ) : undefined
  ) : undefined;

  return (
    <RecommendationSection
      id={`for-you-${variant}`}
      title="Recommended for you"
      description={description}
      badge={badge}
      headerExtra={headerExtra}
      items={result?.items ?? []}
      loading={loading}
      error={error}
      onRetry={retry}
      emptyTitle="No recommendations yet"
      emptyMessage="Approved products will appear here once sellers publish listings and admins approve them."
      emptyAction={
        <Button asChild variant="outline">
          <Link href="/explore">Explore the catalog</Link>
        </Button>
      }
    />
  );
}
