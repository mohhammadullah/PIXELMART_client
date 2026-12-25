"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "@/components/auth/session-provider";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { apiFetch } from "@/lib/session";
import { formatPriceCents } from "@/lib/products";

interface OrderItem {
  productId?: string;
  id?: string;
  productTitle?: string;
  title?: string;
  priceCents?: number;
  quantity?: number;
}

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
  products?: OrderItem[];
  items?: OrderItem[];
  product?: { id?: string; title?: string } | null;
}

function orderItems(order: BuyerOrder): OrderItem[] {
  if (Array.isArray(order.items) && order.items.length > 0) return order.items;
  if (Array.isArray(order.products) && order.products.length > 0) return order.products;
  if (order.product?.title) {
    const fallback: OrderItem = { title: order.product.title };
    if (order.product.id) fallback.id = order.product.id;
    return [fallback];
  }
  return [];
}

export default function BuyerOrdersPage() {
  const { user, loading } = useSession();
  const router = useRouter();

  const [orders, setOrders] = useState<BuyerOrder[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [busy, setBusy] = useState(false);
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
    try {
      const res = await apiFetch(`/api/buyer/orders?page=${page}&limit=${limit}`);
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        setError(err.error ?? "Could not load orders.");
        return;
      }
      const data = (await res.json()) as { orders: BuyerOrder[]; total: number };
      setOrders(data.orders ?? []);
      setTotal(typeof data.total === "number" ? data.total : 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load orders.");
    } finally {
      setBusy(false);
    }
  }, [page, limit]);

  // Load the real order list once the session is resolved (and on page change).
  useEffect(() => {
    if (loading || !user || user.status === "blocked") return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadOrders();
    });
    return () => {
      active = false;
    };
  }, [loading, user, loadOrders]);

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

  const totalPages = Math.ceil(total / limit);

  return (
    <DashboardShell
      role="buyer"
      eyebrow="Order history"
      title="My orders"
      description="Your purchases and their fulfillment status."
      actions={
        <Button asChild variant="outline" size="sm">
          <Link href="/explore">Explore products</Link>
        </Button>
      }
    >
      {error && (
        <p
          role="alert"
          className="mt-6 max-w-2xl rounded-md border border-destructive/40 px-3 py-2 text-sm text-danger-brand"
          onClick={() => setError(null)}
        >
          {error}
        </p>
      )}

      {busy && (
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
          <Card><CardContent className="h-20 animate-pulse rounded bg-muted-surface" /></Card>
          <Card><CardContent className="h-20 animate-pulse rounded bg-muted-surface" /></Card>
        </div>
      )}

      {!busy && orders.length === 0 && (
        <Card className="mb-8">
          <CardContent className="py-10 text-center">
            <p className="font-display text-xl text-ink">No orders yet</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              Your purchases will appear here once you complete a secure Stripe Checkout.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button asChild>
                <Link href="/explore">Explore the catalog</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/account">Back to account</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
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
                      {(() => {
                        const items = orderItems(order);
                        if (items.length === 0) {
                          return <span className="text-muted-foreground">No products</span>;
                        }
                        return items.map((p, idx) => {
                          const key = p.id ?? p.productId ?? `${order._id}-${idx}`;
                          const title = p.title ?? p.productTitle ?? "Product";
                          return (
                            <div key={key} className="flex items-center gap-2 text-xs">
                              <span className="w-2 h-2 rounded-full bg-primary" />
                              {title}
                            </div>
                          );
                        });
                      })()}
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

      {totalPages > 1 && (
        <nav aria-label="Order pagination" className="mt-8 flex items-center justify-center gap-4">
          <Button
            variant="outline"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
          >
            Previous
          </Button>
          <span className="font-mono text-sm tabular-nums text-muted-foreground">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="outline"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
          >
            Next
          </Button>
        </nav>
      )}
    </DashboardShell>
  );
}