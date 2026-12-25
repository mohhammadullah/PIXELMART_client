"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useSession } from "@/components/auth/session-provider";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiFetch } from "@/lib/session";
import { formatPriceCents } from "@/lib/products";

type OrderDto = {
  _id: string;
  productId: string;
  amountCents: number;
  commissionCents: number;
  sellerShareCents: number;
  status: string;
  products?: Array<{ title?: string }>;
};

export default function CheckoutPage() {
  const router = useRouter();
  const { user, loading } = useSession();

  const [order, setOrder] = useState<OrderDto | null>(null);
  const [fetching, setFetching] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const params =
    typeof window === "undefined"
      ? new URLSearchParams()
      : new URLSearchParams(window.location.search);
  const sessionId = params.get("session_id");
  const sessionStatus = params.get("status");

  // Fetch the current buyer's active (pending) order once the session is known.
  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/sign-in");
      return;
    }

    let active = true;
    apiFetch("/api/buyer/orders?page=1&limit=50")
      .then(async (response) => {
        if (!response.ok) throw new Error("Failed to fetch orders");
        return (await response.json()) as { orders: OrderDto[] };
      })
      .then((data) => {
        if (!active) return;
        const pending = (data.orders ?? []).find((item) => item.status === "pending");
        setOrder(pending ?? null);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to fetch orders");
        }
      })
      .finally(() => {
        if (active) setFetching(false);
      });

    return () => {
      active = false;
    };
  }, [loading, user, router]);

  // Stripe redirects back with a result; show it briefly, then return home.
  useEffect(() => {
    if (!sessionId) return;
    const timer = setTimeout(() => router.replace("/"), 6000);
    return () => clearTimeout(timer);
  }, [sessionId, router]);

  async function handlePayClick() {
    if (!order) return;
    setCreating(true);
    setError(null);

    try {
      const response = await apiFetch("/api/buyer/checkout/create-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: order.productId,
          amountCents: order.amountCents,
        }),
      });

      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        throw new Error(data.error ?? "Failed to create checkout session");
      }

      const data = (await response.json()) as { url?: string };
      window.location.href = data.url ?? "/";
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to create checkout session",
      );
      setCreating(false);
    }
  }

  if (loading || fetching) {
    return (
      <div className="page-shell py-16">
        <div className="h-5 w-32 animate-pulse rounded bg-muted-surface" />
        <div className="mt-6 h-10 w-64 animate-pulse rounded bg-muted-surface" />
        <div className="mt-8 max-w-2xl space-y-4">
          <div className="h-48 animate-pulse rounded-xl bg-muted-surface" />
          <div className="h-32 animate-pulse rounded-xl bg-muted-surface" />
        </div>
        <p role="status" className="sr-only">Loading checkout…</p>
      </div>
    );
  }

  if (sessionId) {
    const success = sessionStatus === "payment_success";
    const failed = sessionStatus === "payment_failed";
    return (
      <div className="page-shell py-16">
        <div className="mx-auto max-w-2xl">
          <p className="eyebrow">Checkout result</p>
          <h1 className="mt-4 text-title">
            {success ? "Payment successful" : failed ? "Payment failed" : "Payment cancelled"}
          </h1>
          <Card className={`mt-8 border-2 ${success ? "border-mint" : "border-destructive/50"}`}>
            <CardHeader>
              <CardTitle>
                {success ? "Thank you for your purchase" : failed ? "Payment could not be completed" : "No charge was made"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                {success
                  ? "Your payment has been received. Confirm your order status in My Orders."
                  : failed
                    ? "The payment was not completed. No product access has been granted; check My Orders or return to your cart to try again."
                    : "You cancelled the payment. Your order is still pending and you can try again."}
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild>
                  <Link href="/buyer/orders">View my orders</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/">Back to home</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="page-shell py-16">
        <div className="mx-auto max-w-2xl">
          <p className="eyebrow">Secure checkout</p>
          <h1 className="mt-4 text-title">Nothing to check out</h1>
          <Card className="mt-8">
            <CardHeader>
              <CardTitle>No pending order</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                You do not have an active order. Browse the catalog, choose a product, and start
                a secure Stripe Checkout session from its page.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild>
                  <Link href="/explore">Explore the catalog</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/buyer/orders">View my orders</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const productTitle = order.products?.[0]?.title ?? "Your selected product";

  return (
    <DashboardShell
      role="buyer"
      eyebrow="Secure checkout"
      title="Checkout"
      description="Stripe TEST MODE checkout. Prices are computed from persisted product records."
    >
      <div className="max-w-2xl">
        {error ? (
          <Card role="alert" className="mt-8 border-destructive/40">
            <CardHeader>
              <CardTitle className="text-destructive">Checkout unavailable</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{error}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button variant="outline" onClick={() => router.refresh()}>
                  Try again
                </Button>
                <Button asChild variant="ghost">
                  <Link href="/buyer/orders">View my orders</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <>
            <Card className="mt-8">
              <CardHeader>
                <CardTitle>Order summary</CardTitle>
              </CardHeader>
              <CardContent>
                <dl className="divide-y divide-line">
                  <div className="flex items-center justify-between gap-4 py-3">
                    <dt className="text-sm text-muted-foreground">Product</dt>
                    <dd className="text-right text-sm font-medium text-ink">{productTitle}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3">
                    <dt className="text-sm text-muted-foreground">Price</dt>
                    <dd className="text-right font-mono text-sm tabular-nums text-ink">
                      {formatPriceCents(order.amountCents)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3">
                    <dt className="text-sm text-muted-foreground">Platform commission (10%)</dt>
                    <dd className="text-right font-mono text-sm tabular-nums text-muted-foreground">
                      {formatPriceCents(order.commissionCents)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3">
                    <dt className="text-sm text-muted-foreground">Seller share (90%)</dt>
                    <dd className="text-right font-mono text-sm tabular-nums text-muted-foreground">
                      {formatPriceCents(order.sellerShareCents)}
                    </dd>
                  </div>
                </dl>
              </CardContent>
            </Card>

            <Card className="mt-6">
              <CardHeader>
                <CardTitle>Payment</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">Total due today</p>
                <p className="mt-1 font-display text-3xl font-semibold tabular-nums text-ink">
                  {formatPriceCents(order.amountCents)}
                </p>
                <Button
                  className="mt-6 w-full"
                  size="lg"
                  onClick={handlePayClick}
                  disabled={creating}
                >
                  {creating ? "Opening secure checkout…" : "Pay with card"}
                </Button>
                <p className="mt-3 text-xs text-muted-foreground">
                  Payments are processed by Stripe in test mode. No real charges are made.
                </p>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </DashboardShell>
  );
}
