"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { useSession } from "@/components/auth/session-provider";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiFetch } from "@/lib/session";
import { formatPriceCents } from "@/lib/products";

interface OrderDetail {
  id?: string;
  _id?: string;
  buyerId: string;
  sellerId: string;
  productId: string;
  amountCents: number;
  totalCents?: number;
  commissionCents?: number;
  sellerShareCents?: number;
  status: "pending" | "paid" | "shipped" | "out_for_delivery" | "delivered" | "cancelled" | "expired" | "failed";
  createdAt: string;
  updatedAt?: string;
  product?: { id?: string; title: string; summary?: string; priceCents?: number } | null;
  items?: Array<{ productId: string; productTitle: string; priceCents: number }>;
}

function orderIdOf(order: OrderDetail): string {
  return order.id ?? order._id ?? "";
}

export default function BuyerOrderDetailPage() {
  const { user, loading } = useSession();
  const { id: orderIdParam } = useParams<{ id: string }>();
  const router = useRouter();

  const orderId = orderIdParam || "";
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loadingOrder, setLoadingOrder] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloadBusy, setDownloadBusy] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/sign-in");
      return;
    }
    if (user?.status === "blocked") {
      router.replace("/blocked");
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (!user || !orderId) return;
    apiFetch(`/api/buyer/orders/${orderId}`)
      .then(async (res) => {
        if (!res.ok) {
          const data = (await res.json().catch(() => null)) as { error?: string } | null;
          setError(data?.error || "Order not found or access denied.");
          return null;
        }
        return res.json() as Promise<{ order: OrderDetail }>;
      })
      .then((data) => {
        if (data?.order) setOrder(data.order);
      })
      .catch(() => {
        setError("Failed to load order details.");
      })
      .finally(() => setLoadingOrder(false));
  }, [user, orderId]);

  async function handleDownload() {
    if (!order) return;
    setDownloadBusy(true);
    setDownloadError(null);
    try {
      const res = await apiFetch(`/api/buyer/orders/${orderIdOf(order)}/download`);
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string; code?: string } | null;
        setDownloadError(data?.error || "Download is not available for this order.");
        return;
      }
      const blob = await res.blob();
      const disposition = res.headers.get("content-disposition") || "";
      const match = disposition.match(/filename="?([^";]+)"?/i);
      const filename = match?.[1] || "download";
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      setDownloadError("Download failed. Please try again.");
    } finally {
      setDownloadBusy(false);
    }
  }

  if (loading || (user && loadingOrder && !error && !order)) {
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

  if (!order) {
    return (
      <div className="page-shell py-16">
        <h1 className="mt-4 text-title">Order detail</h1>
        <p className="mt-4 text-muted-foreground">Order could not be loaded.</p>
        {error && (
          <p role="alert" className="mt-6 rounded-md border border-destructive/40 px-3 py-2 text-sm text-danger-brand">
            {error}
          </p>
        )}
        <div className="mt-8">
          <Button variant="outline" onClick={() => router.push("/buyer/orders")}>Back to orders</Button>
        </div>
      </div>
    );
  }

  if (user.id !== order.buyerId && user.id !== order.sellerId) {
    return (
      <div className="page-shell py-16">
        <h1 className="mt-4 text-title">Order detail</h1>
        <p role="alert" className="mt-6 rounded-md border border-destructive/40 px-3 py-2 text-sm text-danger-brand">
          You do not have access to this order.
        </p>
      </div>
    );
  }

  const total = order.totalCents ?? order.amountCents;
  const productTitle = order.product?.title ?? order.items?.[0]?.productTitle ?? "Product";
  const canDownload = order.status === "paid" || order.status === "delivered";

  return (
    <DashboardShell
      role="buyer"
      eyebrow="Order history"
      title="Order detail"
      description="Your purchase details and available downloads."
    >
      <Card>
        <CardHeader>
          <CardTitle>Order #{orderIdOf(order).slice(-6) || orderId.slice(-6)}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <p className="text-sm text-muted-foreground">Date</p>
              <p className="font-medium mt-1">{new Date(order.createdAt).toLocaleDateString()}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total</p>
              <p className="font-medium mt-1">{formatPriceCents(total)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Status</p>
              <Badge
                className={
                  order.status === "paid" ? "bg-mint/15 text-mint"
                  : order.status === "pending" ? "bg-amber/20 text-ink"
                  : order.status === "shipped" ? "bg-primary text-primary-foreground"
                  : order.status === "out_for_delivery" ? "bg-primary/20 text-primary-foreground"
                  : order.status === "delivered" ? "bg-success/20 text-success"
                  : order.status === "cancelled" ? "bg-destructive/10 text-destructive"
                  : "bg-muted-surface text-ink"
                }
              >
                {order.status}
              </Badge>
            </div>
          </div>

          <div className="mt-6">
            <p className="text-sm text-muted-foreground">Product</p>
            <h3 className="font-medium mt-1">{productTitle}</h3>
            {order.product?.summary && (
              <p className="text-xs text-muted-foreground truncate" style={{ maxWidth: 300 }}>
                {order.product.summary}
              </p>
            )}
          </div>

          {order.sellerShareCents !== undefined && order.commissionCents !== undefined && (
            <div className="mt-6 pt-6 border-t border-line">
              <p className="text-sm text-muted-foreground">Payment breakdown</p>
              <div className="grid gap-2 mt-2 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <span className="font-medium">Platform commission</span>
                  <span>{formatPriceCents(order.commissionCents)}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="font-medium">Seller share</span>
                  <span>{formatPriceCents(order.sellerShareCents)}</span>
                </div>
              </div>
            </div>
          )}

          <div className="mt-6 pt-6 border-t border-line">
            <p className="text-sm text-muted-foreground">Download</p>
            {canDownload ? (
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <Button type="button" onClick={() => void handleDownload()} disabled={downloadBusy}>
                  {downloadBusy ? "Preparing download..." : "Download product"}
                </Button>
                {order.productId && (
                  <Button asChild type="button" variant="outline">
                    <Link href={`/products/${order.productId}`}>View product</Link>
                  </Button>
                )}
              </div>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">Download becomes available after payment is confirmed.</p>
            )}
            {downloadError && (
              <p role="alert" className="mt-3 rounded-md border border-destructive/40 px-3 py-2 text-sm text-danger-brand">
                {downloadError}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="mt-8">
        <Button variant="outline" onClick={() => router.push("/buyer/orders")}>
          Back to orders
        </Button>
      </div>
    </DashboardShell>
  );
}
