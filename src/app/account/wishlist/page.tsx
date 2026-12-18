"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, Loader2, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useSession } from "@/components/auth/session-provider";
import {
  API_URL,
  type WishlistItemDto,
  fetchWishlist,
  removeFromWishlist,
  formatBytes,
  formatMimeLabel,
  formatPriceCents,
} from "@/lib/products";

export default function WishlistPage() {
  const { user, loading: sessionLoading, refresh } = useSession();
  const [items, setItems] = useState<WishlistItemDto[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [removing, setRemoving] = useState<Set<string>>(new Set());

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchWishlist(page, limit);
      setItems(response.items);
      setTotal(response.total);
    } catch {
      setError("Could not load your wishlist. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!sessionLoading && !user) return;
    if (user?.status === "blocked") return;

    let cancelled = false;
    (async () => {
      if (cancelled) return;
      await load();
    })();

    return () => {
      cancelled = true;
    };
  }, [sessionLoading, user, page, refresh]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (cancelled) return;
      await load();
    })();

    return () => {
      cancelled = true;
    };
  }, [page]);

  const pages = Math.max(1, Math.ceil(total / limit));

  const handleRemove = async (productId: string) => {
    setRemoving((prev) => new Set(prev).add(productId));
    const result = await removeFromWishlist(productId);
    if ("error" in result) {
      setError(result.error);
    } else {
      setItems((prev) => prev.filter((item) => item.productId !== productId));
      setTotal((prev) => Math.max(0, prev - 1));
    }
    setRemoving((prev) => {
      const next = new Set(prev);
      next.delete(productId);
      return next;
    });
  };

  if (sessionLoading) {
    return (
      <div className="page-shell py-16">
        <div className="h-5 w-40 animate-pulse rounded bg-muted-surface" />
        <div className="mt-6 h-24 max-w-md animate-pulse rounded-lg bg-muted-surface" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="page-shell py-16">
        <div className="max-w-md">
          <p className="eyebrow">Sign in required</p>
          <h1 className="mt-4 text-title">Please sign in to view your wishlist</h1>
          <p className="mt-3 max-w-prose text-sm text-muted-foreground">
            Your wishlist is private to your account. Sign in to see products you&apos;ve saved for later.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/sign-in">Sign in</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/sign-up">Create account</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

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

  return (
    <div className="page-shell py-16">
      <p className="eyebrow">Your wishlist</p>
      <h1 className="mt-4 text-title">Saved for later</h1>
      <p className="mt-3 max-w-prose text-sm text-muted-foreground">
        {total === 0
          ? "Your wishlist is empty. Start exploring to find products you love."
          : `${total} product${total === 1 ? "" : "s"} saved · Page ${page} of ${pages}`}
      </p>

      {error && (
        <div role="alert" className="mt-6 rounded-xl border border-destructive/40 bg-surface p-6">
          <p className="text-sm text-danger-brand">{error}</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={load}>
            Retry
          </Button>
        </div>
      )}

      {loading ? (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="h-80 animate-pulse rounded-xl border border-line bg-muted-surface" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-10 rounded-xl border border-line bg-surface p-10 text-center">
          <Heart className="mx-auto size-12 text-muted-foreground" aria-hidden="true" />
          <h2 className="mt-4 font-display text-xl text-ink">Your wishlist is empty</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Products you save will appear here. Start exploring to find something you love.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button asChild>
              <Link href="/explore">Explore products</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/categories">Browse categories</Link>
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => {
              const product = item.product;
              const previewSrc = product.previewUrl ? `${API_URL}${product.previewUrl}` : null;
              const isRemoving = removing.has(item.productId);

              return (
                <Card key={item.productId} className="group flex h-full flex-col overflow-hidden transition-colors hover:border-ink/30">
                  <Link
                    href={`/products/${product.slug}`}
                    className="block aspect-[4/3] w-full overflow-hidden border-b border-line bg-muted-surface focus-visible:outline-offset-[-2px]"
                  >
                    {previewSrc ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={previewSrc}
                        alt={product.title}
                        className="h-full w-full object-cover transition-opacity duration-200 group-hover:opacity-95"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col justify-between p-5">
                        <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
                          <span className="h-2 rounded-sm bg-primary/30" />
                          <span className="h-2 rounded-sm bg-line" />
                          <span className="h-2 rounded-sm bg-mint/40" />
                          <span className="h-2 rounded-sm bg-line" />
                        </div>
                        <div>
                          <p className="text-xs font-medium text-muted-foreground">
                            {product.category?.name ?? "Digital product"}
                          </p>
                          <p className="mt-1 font-display text-lg text-ink line-clamp-2">
                            {product.title}
                          </p>
                        </div>
                        <p className="font-mono text-xs text-muted-foreground">
                          {formatMimeLabel(product.fileInfo?.mimeType)}
                          {product.fileInfo ? ` · ${formatBytes(product.fileInfo.sizeBytes)}` : ""}
                        </p>
                      </div>
                    )}
                  </Link>

                  <CardHeader className="pb-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {product.category ? (
                        <Link
                          href={`/categories/${product.category.slug}`}
                          className="inline-flex min-h-7 items-center"
                        >
                          <Badge variant="outline">{product.category.name}</Badge>
                        </Link>
                      ) : (
                        <Badge variant="outline">Digital craft</Badge>
                      )}
                      <span className="font-mono text-sm font-semibold tabular-nums text-ink">
                        {formatPriceCents(product.priceCents)}
                      </span>
                    </div>
                    <h2 className="mt-2 font-display text-lg leading-snug text-ink">
                      <Link href={`/products/${product.slug}`} className="hover:text-primary">
                        {product.title}
                      </Link>
                    </h2>
                  </CardHeader>

                  <CardContent className="flex-1 pb-4">
                    <p className="text-sm text-muted-foreground line-clamp-2">{product.summary}</p>
                  </CardContent>

                  <CardFooter className="border-t border-line pt-3 pb-4">
                    <div className="flex w-full items-center justify-between gap-3">
                      <span className="truncate text-xs text-muted-foreground">
                        by {product.seller?.storeName ?? "Independent maker"}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-danger-brand hover:bg-danger-brand/10"
                        onClick={() => handleRemove(item.productId)}
                        disabled={isRemoving}
                        aria-label={`Remove ${product.title} from wishlist`}
                      >
                        {isRemoving ? (
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        )}
                      </Button>
                    </div>
                  </CardFooter>
                </Card>
              );
            })}
          </div>

          {pages > 1 ? (
            <div className="mt-10 flex items-center justify-between border-t border-line pt-6">
              <p className="text-xs text-muted-foreground">
                Page {page} of {pages} · {total} product{total === 1 ? "" : "s"}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page === 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Prev
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page === pages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}