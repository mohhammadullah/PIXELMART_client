"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Heart, Loader2 } from "lucide-react";

import { useSession } from "@/components/auth/session-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SimilarRecommendations } from "@/components/products/similar-recommendations";
import {
  API_URL,
  type PublicProductDto,
  fetchPublicProduct,
  formatBytes,
  formatMimeLabel,
  formatPriceCents,
  checkWishlist,
  addToWishlist,
  removeFromWishlist,
} from "@/lib/products";
import { addToCart, readCart } from "@/lib/cart";
import { apiFetch } from "@/lib/session";

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { user, loading: sessionLoading } = useSession();
  const [product, setProduct] = useState<PublicProductDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [inWishlist, setInWishlist] = useState(false);
  const [wishlistChecked, setWishlistChecked] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [buying, setBuying] = useState(false);
  const [buyError, setBuyError] = useState<string | null>(null);
  const [cartAdded, setCartAdded] = useState(false);
  const canUseWishlist = user?.role === "buyer";
  const checking = canUseWishlist && !wishlistChecked;
  const inCart =
    cartAdded || (user?.role === "buyer" && product ? readCart(user.id).some((item) => item.productId === product.id) : false);

  useEffect(() => {
    let active = true;
    void fetchPublicProduct(id).then((data) => {
      if (!active) return;
      setProduct(data);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (!product || !canUseWishlist) return;
    let active = true;
    void checkWishlist(product.id).then((result) => {
      if (!active) return;
      setInWishlist(result.inWishlist);
      setWishlistChecked(true);
    });
    return () => {
      active = false;
    };
  }, [product, canUseWishlist]);

  const handleToggleWishlist = async () => {
    if (!product || !canUseWishlist) return;
    setToggling(true);
    if (inWishlist) {
      const result = await removeFromWishlist(product.id);
      if (!("error" in result)) {
        setInWishlist(false);
      }
    } else {
      const result = await addToWishlist(product.id);
      if (!("error" in result)) {
        setInWishlist(true);
      }
    }
    setToggling(false);
  };

  const handleAddToCart = () => {
    if (!product) return;
    if (!user) {
      router.push(`/sign-in?next=/products/${product.slug}`);
      return;
    }
    if (user.role !== "buyer") {
      setBuyError("Only buyer accounts can use the cart.");
      return;
    }
    addToCart(user.id, product.id);
    setCartAdded(true);
  };

  const handleBuy = async () => {
    if (!product) return;
    if (!user) {
      router.push(`/sign-in?next=/products/${product.slug}`);
      return;
    }
    setBuying(true);
    setBuyError(null);
    try {
      const res = await apiFetch("/api/buyer/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id, quantity: 1 }),
      });
      if (res.status === 409) {
        router.push("/checkout");
        return;
      }
      if (res.status === 401) {
        router.push(`/sign-in?next=/products/${product.slug}`);
        return;
      }
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "Could not start checkout.");
      }
      router.push("/checkout");
    } catch (err) {
      setBuyError(err instanceof Error ? err.message : "Could not start checkout.");
      setBuying(false);
    }
  };

  if (loading) {
    return (
      <div className="page-shell py-16">
        <div className="h-5 w-32 animate-pulse rounded bg-muted-surface" />
        <div className="mt-6 grid gap-10 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="aspect-[4/3] animate-pulse rounded-xl bg-muted-surface" />
          <div className="h-72 animate-pulse rounded-xl bg-muted-surface" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="page-shell py-16">
        <p className="eyebrow">Product</p>
        <h1 className="mt-3 text-title">Product not found</h1>
        <p className="mt-3 max-w-prose text-sm text-muted-foreground">
          This listing does not exist or has not been approved for public discovery yet.
        </p>
        <div className="mt-6">
          <Button asChild variant="outline">
            <Link href="/explore">Back to explore</Link>
          </Button>
        </div>
      </div>
    );
  }

  const previewSrc = product.previewUrl ? `${API_URL}${product.previewUrl}` : null;

  return (
    <div className="page-shell py-16">
      <div className="mb-6 flex flex-wrap items-center gap-3 text-sm">
        <Link
          href="/explore"
          className="inline-flex min-h-11 items-center font-medium text-primary"
        >
          ← Explore
        </Link>
        {product.category ? (
          <>
            <span className="text-muted-foreground">/</span>
            <Link
              href={`/categories/${product.category.slug}`}
              className="inline-flex min-h-11 items-center text-muted-foreground hover:text-ink"
            >
              {product.category.name}
            </Link>
          </>
        ) : null}
      </div>

      <div className="grid gap-10 lg:grid-cols-[1.25fr_0.75fr] lg:items-start">
        <div className="flex flex-col gap-8">
          <div className="aspect-[4/3] overflow-hidden rounded-xl border border-line bg-muted-surface hover:border-primary transition-colors">
            {previewSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewSrc}
                alt={product.title}
                className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
              />
            ) : (
              <div className="flex h-full w-full flex-col justify-between p-8">
                <div className="grid grid-cols-4 gap-2" aria-hidden="true">
                  <span className="h-2.5 rounded-sm bg-primary/30" />
                  <span className="h-2.5 rounded-sm bg-line" />
                  <span className="h-2.5 rounded-sm bg-mint/40" />
                  <span className="h-2.5 rounded-sm bg-line" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">
                    {product.category?.name ?? "Digital product"}
                  </p>
                  <p className="mt-2 font-display text-2xl text-ink">{product.title}</p>
                </div>
                <p className="font-mono text-xs text-muted-foreground">
                  {formatMimeLabel(product.fileInfo?.mimeType)}
                  {product.fileInfo ? ` · ${formatBytes(product.fileInfo.sizeBytes)}` : ""}
                </p>
              </div>
            )}
          </div>

          <section aria-labelledby="about-heading" className="border-t border-line pt-8">
            <h2 id="about-heading" className="text-xl">
              About this release
            </h2>
            <p className="measure mt-4 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
              {product.description}
            </p>
          </section>

          <section aria-labelledby="included-heading" className="border-t border-line pt-8">
            <h2 id="included-heading" className="text-xl">
              What&apos;s included
            </h2>
            <ul className="mt-4 flex flex-col gap-2.5 text-sm text-ink">
              {product.whatsIncluded.map((item, idx) => (
                <li key={`${item}-${idx}`} className="flex items-start gap-2.5">
                  <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-mint" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          {product.tags.length > 0 ? (
            <section aria-labelledby="tags-heading" className="border-t border-line pt-8">
              <h2 id="tags-heading" className="text-sm font-medium text-muted-foreground">
                Tags
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {product.tags.map((tag) => (
                  <Badge key={tag} variant="outline">
                    {tag}
                  </Badge>
                ))}
              </div>
            </section>
          ) : null}
        </div>

        <Card className="lg:sticky lg:top-24">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              {product.category ? (
                <Badge variant="default">{product.category.name}</Badge>
              ) : null}
              <Badge variant="success">Approved release</Badge>
              {canUseWishlist ? (
                <Button
                  variant="ghost"
                  size="icon"
                  className={`h-8 w-8 rounded-full ${
                    inWishlist ? "text-danger-brand hover:bg-danger-brand/10" : "text-muted-foreground hover:bg-muted-foreground/10"
                  } ${checking || toggling ? "opacity-50 pointer-events-none" : ""}`}
                  onClick={handleToggleWishlist}
                  disabled={checking || toggling}
                  aria-label={inWishlist ? `Remove ${product.title} from wishlist` : `Add ${product.title} to wishlist`}
                  aria-pressed={inWishlist}
                >
                  {toggling ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Heart
                      className={`h-4 w-4 ${inWishlist ? "fill-current" : ""}`}
                      aria-hidden="true"
                    />
                  )}
                </Button>
              ) : null}
            </div>
            <h1 className="mt-3 text-title">{product.title}</h1>
            <p className="mt-2 text-sm text-muted-foreground">{product.summary}</p>
          </CardHeader>

          <CardContent className="flex flex-col gap-6">
            <div className="border-y border-line py-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground">Price</p>
                <p className="font-mono text-2xl font-semibold tabular-nums text-ink">
                  {formatPriceCents(product.priceCents)}
                </p>
              </div>
            </div>

            <dl className="flex flex-col gap-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Seller</dt>
                <dd className="font-medium text-ink">
                  {product.seller?.storeName ?? "Independent maker"}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Format</dt>
                <dd className="font-mono text-ink">
                  {formatMimeLabel(product.fileInfo?.mimeType)}
                </dd>
              </div>
              {product.fileInfo ? (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">File size</dt>
                  <dd className="font-mono text-ink">{formatBytes(product.fileInfo.sizeBytes)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Reviews</dt>
                <dd className="text-ink">
                  {product.ratingCount > 0
                    ? `${product.ratingAvg.toFixed(1)} (${product.ratingCount})`
                    : "No reviews yet"}
                </dd>
              </div>
            </dl>

            <div className="flex flex-col gap-3">
              <Button
                type="button"
                className="w-full"
                onClick={() => void handleBuy()}
                disabled={buying || sessionLoading}
              >
                {buying ? "Starting secure checkout..." : `Buy now — ${formatPriceCents(product.priceCents)}`}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={handleAddToCart}
                disabled={sessionLoading}
              >
                {inCart ? "In cart" : "Add to cart"}
              </Button>
              {inCart ? (
                <p className="text-xs text-muted-foreground">
                  <Link href="/cart" className="text-primary underline underline-offset-4">View cart</Link>
                </p>
              ) : null}
              {buyError ? (
                <p className="text-sm text-destructive" role="alert">{buyError}</p>
              ) : null}
              <p className="text-xs text-muted-foreground">
                Secure Stripe test checkout. You&apos;ll confirm payment on the next step.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <SimilarRecommendations
        productId={product.id}
        categoryName={product.category?.name ?? null}
        limit={3}
        relatedLimit={3}
      />
    </div>
  );
}
