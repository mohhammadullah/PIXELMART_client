"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "@/components/auth/session-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiFetch } from "@/lib/session";
import { formatPriceCents } from "@/lib/products";

interface SellerOrder {
  _id: string;
  buyerId: string;
  sellerId: string;
  productId: string;
  amountCents: number;
  commissionCents: number;
  sellerShareCents: number;
  status: "pending" | "paid" | "failed" | "cancelled" | "expired" | "shipped" | "out_for_delivery" | "delivered";
  createdAt: string;
  updatedAt?: string;
  buyer?: {
    name: string;
    email: string;
  };
  product?: {
    title: string;
    slug: string;
  };
}

interface SellerOrdersPageData {
  orders: SellerOrder[];
  total: number;
  page: number;
  lastPage: number;
}

export default function SellerOrdersPage() {
  const { user, loading, refresh } = useSession();
  const router = useRouter();

  const [orders, setOrders] = useState<SellerOrder[]>([]);
  const [lastPage, setLastPage] = useState(1);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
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
      const res = await apiFetch(
        `/api/seller/orders?page=${page}&limit=${limit}`,
      );
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        setError(err.error ?? "Could not load orders.");
        return;
      }
      const data = (await res.json()) as SellerOrdersPageData;
      setOrders(data.orders ?? []);
      setLastPage(Math.max(1, data.lastPage ?? 1));
      setMessage(`${data.orders.length} order${data.orders.length !== 1 ? "s" : ""} loaded.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load orders.");
    } finally {
      setBusy(false);
    }
  }, [page, limit]);

  // Load the real seller order list once the session is resolved (and on page change).
  useEffect(() => {
    if (loading || !user || user.status === "blocked") return;
    if (user.role !== "seller" && user.role !== "admin") return;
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

  if (user.role !== "seller" && user.role !== "admin") {
    return (
      <div className="page-shell py-16">
        <div className="mx-auto max-w-xl">
          <p className="eyebrow">Seller workspace</p>
          <h1 className="mt-4 text-title">Seller order management</h1>
          <Card role="alert" className="mt-8 border-destructive/40">
            <CardHeader>
              <CardTitle className="text-destructive">Seller access required</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Only approved sellers and admins can view seller orders. Apply once and an
                administrator will review your studio; your application stays editable while it
                is pending.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild>
                  <Link href="/seller/apply">Become a seller</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/account">Back to account</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="page-shell py-16">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow">Seller workspace</p>
          <h1 className="mt-4 text-title">My orders</h1>
        </div>
        <Button
          asChild
          variant="outline"
          onClick={() => router.push("/seller/products/new")}
        >
          <Link href="/seller/products/new">New product</Link>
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
          <Card><CardContent className="h-20 animate-pulse rounded bg-muted-surface" /></Card>
        </div>
      )}

      {!busy && orders.length === 0 && (
        <div className="mb-8 text-center">
          <p className="text-sm font-medium text-muted-foreground">
            No orders yet
          </p>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            Orders containing your products will appear here once buyers purchase them.
          </p>
        </div>
      )}

      {!busy && orders.length > 0 && (
        <div role="region" aria-label="Your orders" className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs font-medium text-muted-foreground">
                <th className="pb-3 pr-4">Order</th>
                <th className="pb-3 pr-4">Buyer</th>
                <th className="pb-3 pr-4">Product</th>
                <th className="pb-3 pr-4">Total</th>
                <th className="pb-3 text-right">Status</th>
                <th className="pb-3 text-right">Actions</th>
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
                    : order.status === "out_for_delivery"
                    ? "bg-primary/80 text-primary"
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
                    : order.status === "out_for_delivery"
                    ? "Out for delivery"
                    : order.status === "delivered"
                    ? "Delivered"
                    : order.status === "cancelled"
                    ? "Cancelled"
                    : "Unknown";

                return (
                  <tr
                    key={order._id}
                    className="border-b border-line transition-colors hover:bg-muted-surface"
                  >
                    <td className="py-4 pr-4">
                      <div className="font-medium text-ink">
                        {order._id.slice(-6)}
                      </div>
                      <div className="mt-0.5 text-xs text-muted-foreground">
                        created {new Date(order.createdAt).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="py-4 pr-4">
                      {order.buyer
                        ? `${order.buyer.name} (${order.buyer.email})`
                        : "Unknown buyer"}
                    </td>
                    <td className="py-4 pr-4">
                      {order.product
                        ? <a
                          href={`/products/${order.product.slug}`}
                          className="text-primary hover:underline"
                        >
                          {order.product.title}
                        </a>
                        : "Unknown product"}
                    </td>
                    <td className="py-4 pr-4 font-mono tabular-nums">
                      {formatPriceCents(totalCents)}
                    </td>
                    <td className="py-4 text-right">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${statusClass}`}
                      >
                        {statusLabel}
                      </span>
                    </td>
                    <td className="py-4 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => router.push(`/seller/orders/${order._id}`)}
                      >
                        View
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {lastPage > 1 && (
          <nav aria-label="Seller order pagination">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
              >
                Prev
              </Button>
              <span className="font-mono text-sm tabular-nums text-muted-foreground">
                Page {page} of {lastPage}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
                disabled={page >= lastPage}
              >
                Next
              </Button>
            </div>
          </nav>
        )}
        <Button
          variant="outline"
          size="sm"
          disabled={orders.length === 0}
          onClick={() => {
            if (orders[0]?._id) router.push(`/seller/orders/${orders[0]._id}`);
          }}
        >
          View order
        </Button>
      </div>
    </div>
  );
}