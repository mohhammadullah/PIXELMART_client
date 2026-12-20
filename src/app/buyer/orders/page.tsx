"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "@/components/auth/session-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiFetch } from "@/lib/session";
import { formatPriceCents } from "@/lib/products";

interface BuyerOrder {
  _id: string;
  buyerId: string;
  sellerId: string;
  productId: string;
  amountCents: number;
  commissionCents: number;
  sellerShareCents: number;
  status: "pending" | "paid" | "shipped" | "out_for_delivery" | "delivered" | "cancelled" | "expired";
  createdAt: string;
  products?: Array<{ id: string; title: string; priceCents: number; quantity?: number }>;
}

interface ProductItem {
  id: string;
  title: string;
  priceCents?: number;
  quantity?: number;
}

export default function BuyerOrdersPage() {
  const { user, loading, refresh } = useSession();
  const router = useRouter();

  const [orders, setOrders] = useState<BuyerOrder[]>([]);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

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

  const loadOrders = useCallback(async () => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await apiFetch(`/api/buyer/orders?page=${page}&limit=${limit}`);
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        setError(err.error ?? "Could not load orders.");
        return;
      }
      const data = (await res.json()) as { orders: BuyerOrder[]; total: number };
      setOrders(data.orders);
      setMessage(`${data.orders.length} order${data.orders.length !== 1 ? "s" : ""} loaded.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load orders.");
    } finally {
      setBusy(false);
    }
  }, [page, limit]);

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

  return (
    <div className="page-shell py-16">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow">Order history</p>
          <h1 className="mt-4 text-title">My orders</h1>
        </div>
        <Button asChild variant="outline">
          <Link href="/checkout">Place new order</Link>
        </Button>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-6 max-w-2xl rounded-md border border-destructive/40 px-3 py-2 text-sm text-danger-brand"
          onClick={() => setError(null)}
        >
          {error}
        </p>
      )}

      {message && (
        <p
          role="status"
          className="mt-6 max-w-2xl rounded-md border border-mint/40 px-3 py-2 text-sm text-muted-foreground"
        >
          {message}
        </p>
      )}

      {busy && (
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
          <Card><CardContent className="h-20 animate-pulse rounded bg-muted-surface" /></Card>
          <Card><CardContent className="h-20 animate-pulse rounded bg-muted-surface" /></Card>
        </div>
      )}

      {!busy && orders.length === 0 && (
        <div className="mb-8 text-center">
          <p className="text-sm font-medium text-muted-foreground">
            No orders yet
          </p>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            Place your first order using Stripe Checkout.
          </p>
        </div>
      )}

      {!busy && orders.length > 0 && (
        <div role="region" aria-label="Your orders" className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs font-medium text-muted-foreground">
                <th className="pb-3 pr-4">Date</th>
                <th className="pb-3 pr-4">Products</th>
                <th className="pb-3 pr-4">Total</th>
                <th className="pb-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => {
                const totalCents = order.amountCents || 0;
                const statusClass =
                  order.status === "paid"
                    ? "bg-mint/15 text-mint"
                  : order.status === "pending"
                    ? "bg-amber/20 text-ink"
                  : order.status === "shipped"
                    ? "bg-primary text-primary-foreground"
                  : order.status === "delivered"
                    ? "bg-success/20 text-success"
                  : order.status === "cancelled"
                    ? "bg-destructive/10 text-destructive"
                    : "bg-muted-surface text-ink";

                const statusLabel =
                  order.status === "paid"
                    ? "Paid"
                  : order.status === "pending"
                    ? "Pending"
                  : order.status === "shipped"
                    ? "Shipped"
                  : order.status === "delivered"
                    ? "Delivered"
                  : order.status === "cancelled"
                    ? "Cancelled"
                  : "Unknown";

                return (
                  <tr
                    key={order._id}
                    className="border-b border-line transition-colors hover:bg-muted-surface focus-within:bg-muted-surface/50"
                  >
                    <td className="py-4 pr-4">
                      <div className="font-medium text-ink">
                        {new Date(order.createdAt).toLocaleDateString()}
                      </div>
                      <div className="mt-0.5 text-xs text-muted-foreground">
                        {order.status}
                      </div>
                    </td>
                    <td className="py-4 pr-4">
                      {order.products
                        ? order.products.map(
                            (p: ProductItem) =>
                              <div
                                key={p.id}
                                className="flex items-center gap-2 text-xs"
                              >
                                <span className="w-2 h-2 rounded-full bg-primary" />
                                {p.title ?? "Product"}
                              </div>
                          )
                        : (
                            <span className="text-muted-foreground">No products</span>
                          )}
                      </td>
                    <td className="py-4 pr-4">
                      <div className="font-medium text-ink">{formatPriceCents(totalCents)}</div>
                    </td>
                    <td className="py-4 text-right">
                      <span className={statusClass}>{statusLabel}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <nav className="mt-8">
        <Button
          variant="outline"
          onClick={() => setPage((p) => p - 1)}
          disabled={page <= 1}
        >
          Previous
        </Button>
        <span className="mx-4">
          Page {page} of {Math.ceil((orders.length || 0) / limit)}</span>
        <Button
          variant="outline"
          onClick={() => setPage((p) => p + 1)}
          disabled={Math.ceil((orders.length || 0) / limit) <= page}
        >
          Next
        </Button>
      </nav>
    </div>
  );
}