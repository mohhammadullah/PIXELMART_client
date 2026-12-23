"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, ShoppingCart, Trash2 } from "lucide-react";

import { useSession } from "@/components/auth/session-provider";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { readCart, removeFromCart, type CartItem } from "@/lib/cart";
import {
  API_URL,
  type PublicProductDto,
  fetchPublicProduct,
  formatPriceCents,
} from "@/lib/products";
import { apiFetch } from "@/lib/session";

type CartLine = {
  item: CartItem;
  product: PublicProductDto | null;
  unavailableReason: string | null;
};

function isCheckoutEligible(line: CartLine): line is CartLine & { product: PublicProductDto } {
  return line.product !== null && line.product.status === "approved";
}

export default function CartPage() {
  const router = useRouter();
  const { user, loading: sessionLoading } = useSession();
  const [lines, setLines] = useState<CartLine[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [checkingOutId, setCheckingOutId] = useState<string | null>(null);

  useEffect(() => {
    if (sessionLoading) return;
    if (!user) {
      router.replace("/sign-in?next=/cart");
      return;
    }
    if (user.role !== "buyer") {
      return;
    }

    let active = true;
    const items = readCart(user.id);
    void Promise.all(
      items.map(async (item) => {
        const product = await fetchPublicProduct(item.productId);
        if (!product) {
          return { item, product: null, unavailableReason: "This product is no longer available." } satisfies CartLine;
        }
        if (product.status !== "approved") {
          return { item, product, unavailableReason: "This product is not currently available for purchase." } satisfies CartLine;
        }
        return { item, product, unavailableReason: null } satisfies CartLine;
      }),
    )
      .then((resolved) => {
        if (!active) return;
        setLines(resolved);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Could not load your cart.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [sessionLoading, user, router]);

  const eligibleLines = useMemo(() => lines.filter(isCheckoutEligible), [lines]);
  const subtotalCents = eligibleLines.reduce((sum, line) => sum + line.product.priceCents * line.item.quantity, 0);
  const discountCents = 0;
  const totalCents = subtotalCents - discountCents;

  const handleRemove = (productId: string) => {
    if (!user) return;
    removeFromCart(user.id, productId);
    setLines((current) => current.filter((line) => line.item.productId !== productId));
  };

  const handleCheckout = async (productId?: string) => {
    if (!user) {
      router.push("/sign-in?next=/cart");
      return;
    }
    const target = productId
      ? eligibleLines.find((line) => line.product.id === productId)
      : eligibleLines[0];
    if (!target) {
      setError("No available items to checkout.");
      return;
    }

    setCheckingOutId(target.product.id);
    setError(null);
    try {
      // Server revalidates approval/availability and uses the current DB price.
      const res = await apiFetch("/api/buyer/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: target.product.id, quantity: 1 }),
      });
      if (res.status === 409) {
        router.push("/checkout");
        return;
      }
      if (res.status === 401) {
        router.push("/sign-in?next=/cart");
        return;
      }
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "Could not start checkout.");
      }
      router.push("/checkout");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start checkout.");
      setCheckingOutId(null);
    }
  };

  const cartLoading = user?.role === "buyer" ? loading : false;
  if (sessionLoading || cartLoading) {
    return (
      <DashboardShell
        role="buyer"
        eyebrow="Buyer workspace"
        title="Cart"
        description="Review your selected digital products before secure checkout."
      >
        <Card>
          <CardContent className="flex items-center gap-3 py-10 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            <span>Loading your cart...</span>
          </CardContent>
        </Card>
      </DashboardShell>
    );
  }

  if (!user) return null;

  if (user.role !== "buyer") {
    return (
      <DashboardShell
        role={user.role === "seller" ? "seller" : "admin"}
        eyebrow="Workspace"
        title="Cart"
        description="The shopping cart is available for buyer accounts."
      >
        <Card>
          <CardHeader>
            <CardTitle>Buyer cart only</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Buyer cart actions are only available to buyer accounts. You can continue from your workspace.
            </p>
            <Button asChild variant="outline">
              <Link href="/account">Go to account</Link>
            </Button>
          </CardContent>
        </Card>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell
      role="buyer"
      eyebrow="Buyer workspace"
      title="Cart"
      description="Review selected products. Prices and availability are revalidated from the server before checkout."
      actions={
        <Button asChild variant="outline">
          <Link href="/explore">Continue shopping</Link>
        </Button>
      }
    >
      {error ? (
        <Card role="alert" className="border-destructive/40">
          <CardHeader>
            <CardTitle className="text-destructive">Cart action failed</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{error}</p>
          </CardContent>
        </Card>
      ) : null}

      {lines.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShoppingCart className="size-5" aria-hidden="true" />
              Your cart is empty
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              You haven&apos;t added any digital products yet. Browse the catalog to find something to download.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild>
                <Link href="/explore">Explore products</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/buyer/orders">View orders</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
          <div className="space-y-4">
            {lines.map((line) => {
              const product = line.product;
              const productId = product?.id ?? line.item.productId;
              const title = product?.title ?? "Unavailable product";
              const seller = product?.seller?.storeName ?? "Independent maker";
              const previewSrc = product?.previewUrl ? `${API_URL}${product.previewUrl}` : null;
              const priceCents = product?.priceCents ?? 0;
              const lineTotalCents = priceCents * line.item.quantity;
              const unavailable = !isCheckoutEligible(line);
              return (
                <Card key={line.item.productId} className={unavailable ? "opacity-90" : ""}>
                  <CardContent className="p-4 sm:p-5">
                    <div className="flex flex-col gap-4 sm:flex-row">
                      <Link href={product ? `/products/${product.slug}` : "/explore"} className="shrink-0">
                        <div className="h-28 w-full overflow-hidden rounded-lg border border-line bg-muted-surface sm:w-36">
                          {previewSrc ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={previewSrc} alt={title} className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                              No preview
                            </div>
                          )}
                        </div>
                      </Link>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs text-muted-foreground">Digital product</p>
                            <Link href={product ? `/products/${product.slug}` : "/explore"} className="mt-1 block font-semibold text-ink hover:text-primary">
                              {title}
                            </Link>
                            <p className="mt-1 text-sm text-muted-foreground">Seller: {seller}</p>
                          </div>
                          <div className="text-left sm:text-right">
                            <p className="font-mono text-sm tabular-nums text-ink">{product ? formatPriceCents(priceCents) : "—"}</p>
                            <p className="mt-1 text-xs text-muted-foreground">Qty: {line.item.quantity} (digital)</p>
                          </div>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          {product?.category ? <Badge variant="outline">{product.category.name}</Badge> : null}
                          {unavailable ? <Badge variant="warning">Unavailable</Badge> : <Badge variant="success">Available</Badge>}
                        </div>
                        {line.unavailableReason ? (
                          <p className="mt-2 text-sm text-destructive" role="status">{line.unavailableReason}</p>
                        ) : null}

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                          <div className="text-sm text-muted-foreground">
                            <span>Discount: $0.00</span>
                            <span className="mx-2 text-line">|</span>
                            <span className="font-medium text-ink">Line total: {product ? formatPriceCents(lineTotalCents) : "—"}</span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleRemove(productId)}
                              aria-label={`Remove ${title} from cart`}
                            >
                              <Trash2 className="size-4" aria-hidden="true" />
                              Remove
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => void handleCheckout(productId)}
                              disabled={unavailable || checkingOutId !== null}
                            >
                              {checkingOutId === productId ? "Starting checkout..." : "Checkout this item"}
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <Card className="lg:sticky lg:top-24">
            <CardHeader>
              <CardTitle>Order summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <dl className="divide-y divide-line text-sm">
                <div className="flex items-center justify-between gap-4 py-2">
                  <dt className="text-muted-foreground">Items</dt>
                  <dd className="font-medium text-ink">{lines.length}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-2">
                  <dt className="text-muted-foreground">Subtotal</dt>
                  <dd className="font-mono tabular-nums text-ink">{formatPriceCents(subtotalCents)}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-2">
                  <dt className="text-muted-foreground">Discount</dt>
                  <dd className="font-mono tabular-nums text-ink">{formatPriceCents(discountCents)}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-2">
                  <dt className="font-medium text-ink">Final total</dt>
                  <dd className="font-mono text-base font-semibold tabular-nums text-ink">{formatPriceCents(totalCents)}</dd>
                </div>
              </dl>
              {eligibleLines.length > 1 ? (
                <p className="text-xs text-muted-foreground">
                  Secure checkout processes one digital product at a time. “Proceed to checkout” will start checkout for the first available item.
                </p>
              ) : null}
              <Button
                type="button"
                className="w-full"
                onClick={() => void handleCheckout()}
                disabled={eligibleLines.length === 0 || checkingOutId !== null}
              >
                {checkingOutId ? "Starting secure checkout..." : "Proceed to checkout"}
              </Button>
              <Button asChild type="button" variant="outline" className="w-full">
                <Link href="/explore">Continue shopping</Link>
              </Button>
              <p className="text-xs text-muted-foreground">
                Prices and availability are checked again on the server before an order is created. No order is created when adding to cart.
              </p>
            </CardContent>
          </Card>
        </div>
      )}
    </DashboardShell>
  );
}
