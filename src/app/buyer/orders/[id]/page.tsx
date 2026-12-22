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
  _id: string;
  buyerId: string;
  sellerId: string;
  productId: string;
  amountCents: number;
  commissionCents: number;
  sellerShareCents: number;
  status: "pending" | "paid" | "shipped" | "out_for_delivery" | "delivered" | "cancelled" | "expired";
  createdAt: string;
  updatedAt?: string;
  product?: {
    title: string;
    summary: string;
    priceCents: number;
  };
}

export default function BuyerOrderDetailPage() {
  const { user, loading, refresh } = useSession();
  const { id: orderIdParam } = useParams<{ id: string }>();
  const router = useRouter();

  const orderId = orderIdParam || "";
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loadingOrder, setLoadingOrder] = useState(true);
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

  useEffect(() => {
    if (!user || !orderId) return;

    apiFetch(`/api/buyer/orders/${orderId}`)
      .then((res) => {
        if (!res.ok) {
          setError("Order not found or access denied.");
          setLoadingOrder(false);
          return;
        }
        return res.json();
      })
      .then((data) => {
        setOrder(data.order);
        setLoadingOrder(false);
      })
      .catch(() => {
        setError("Failed to load order details.");
        setLoadingOrder(false);
      });
  }, [user, orderId, router]);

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

  if (!order) {
    return (
      <div className="page-shell py-16">
        <h1 className="mt-4 text-title">Order detail</h1>
        <p className="mt-4 text-muted-foreground">
          Loading order detail&hellip;
        </p>
        {error && (
          <p
            role="alert"
            className="mt-6 rounded-md border border-destructive/40 px-3 py-2 text-sm text-danger-brand"
          >
            {error}
          </p>
        )}
      </div>
    );
  }

  // Verify access: only the buyer or seller associated with the order may view it
  if (user.id !== order.buyerId && user.id !== order.sellerId) {
    return (
      <div className="page-shell py-16">
        <h1 className="mt-4 text-title">Order detail</h1>
        <p
          role="alert"
          className="mt-6 rounded-md border border-destructive/40 px-3 py-2 text-sm text-danger-brand"
        >
          You do not have access to this order.
        </p>
      </div>
    );
  }

  return (
    <DashboardShell
      role="buyer"
      eyebrow="Order history"
      title="Order detail"
      description="Your purchase details and available downloads."
    >
      <Card>
        <CardHeader>
          <CardTitle>Order #{order._id.slice(-6)}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <p className="text-sm text-muted-foreground">Date</p>
              <p className="font-medium mt-1">
                {new Date(order.createdAt).toLocaleDateString()}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total</p>
              <p className="font-medium mt-1">
                {formatPriceCents(order.amountCents)}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Status</p>
              <Badge
                className={
                  order.status === "paid"
                    ? "bg-mint/15 text-mint"
                  : order.status === "pending"
                    ? "bg-amber/20 text-ink"
                  : order.status === "shipped"
                    ? "bg-primary text-primary-foreground"
                  : order.status === "out_for_delivery"
                    ? "bg-primary/20 text-primary-foreground"
                  : order.status === "delivered"
                    ? "bg-success/20 text-success"
                  : order.status === "cancelled"
                    ? "bg-destructive/10 text-destructive"
                  : "bg-muted-surface text-ink"
                }
              >
                {order.status}
              </Badge>
            </div>
          </div>

          {order.product && (
            <div className="mt-6">
              <p className="text-sm text-muted-foreground">Product</p>
              <h3 className="font-medium mt-1">{order.product.title}</h3>
              <p className="text-xs text-muted-foreground truncate" style={{ maxWidth: 300 }}>
                {order.product.summary}
              </p>
            </div>
          )}

          {order.sellerShareCents !== undefined && order.commissionCents !== undefined && (
            <div className="mt-6 pt-6 border-t border-line">
              <p className="text-sm text-muted-foreground">Payment breakdown</p>
              <div className="grid gap-2">
                <div>
                  <span className="font-medium">Platform commission</span>
                  <span>{formatPriceCents(order.commissionCents)}</span>
                </div>
                <div>
                  <span className="font-medium">Seller share</span>
                  <span>{formatPriceCents(order.sellerShareCents)}</span>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="mt-8">
        <Button
          variant="outline"
          onClick={() => router.push("/buyer/orders")}
        >
          ← Back to orders
        </Button>
      </div>
    </DashboardShell>
  );
}