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

interface SellerOrderDetail {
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
  product?: {
    title: string;
    summary: string;
    priceCents: number;
    tags: string[];
  };
  buyer?: {
    name: string;
    email: string;
  };
}

export default function SellerOrderDetailPage() {
  const { user, loading } = useSession();
  const { id: orderIdParam } = useParams<{ id: string }>();
  const router = useRouter();

  const orderId = orderIdParam || "";
  const [order, setOrder] = useState<SellerOrderDetail | null>(null);
  const [loadingOrder, setLoadingOrder] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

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

    apiFetch(`/api/buyer/seller/orders/${orderId}`)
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

  // Authorization: seller can only view orders containing their product; admin can view any
  if (user.role !== "admin" && order.sellerId !== user.id) {
    return (
      <div className="page-shell py-16">
        <h1 className="mt-4 text-title">Order detail</h1>
        <p
          role="alert"
          className="mt-6 rounded-md border border-destructive/40 px-3 py-2 text-sm text-danger-brand"
        >
          You do not have access to this order. It does not contain your product.
        </p>
      </div>
    );
  }

  // Determine allowed status updates for seller
  const validFulfillmentStatuses = [
    "pending",
    "shipped",
    "out_for_delivery",
    "delivered",
    "cancelled",
  ];
  const paymentOnlyStatuses = ["pending", "paid", "failed", "cancelled", "expired"];

  const canUpdateStatus = validFulfillmentStatuses.includes(order.status);
  const sellerCanChangePayment = paymentOnlyStatuses.includes(order.status);
  const sellerCanUpdateStatus = canUpdateStatus;

  const statusOptions: Array<{ value: string; label: string; disabled: boolean }> = [
    { value: "pending", label: "Pending", disabled: false },
    { value: "shipped", label: "Shipped", disabled: !canUpdateStatus },
    { value: "out_for_delivery", label: "Out for delivery", disabled: !canUpdateStatus },
    { value: "delivered", label: "Delivered", disabled: !canUpdateStatus },
    {
      value: "cancelled",
      label: "Cancelled",
      disabled: !canUpdateStatus && order.status !== "cancelled",
    },
  ];

  const handleStatusUpdate = async (newStatus: string) => {
    if (sellerCanChangePayment) {
      // Payment statuses are protected; show warning but allow attempt
      setMessage("Payment status is protected — only the webhook may set payment status.");
      return;
    }
    setMessage("Sellers cannot change payment status. Use only fulfillment statuses: pending, shipped, out_for_delivery, delivered, cancelled.");
    return;
  };

  return (
    <DashboardShell
      role="seller"
      eyebrow="Seller workspace"
      title="Order detail"
      description="Order information and fulfillment actions for your listing."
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
              <p className="text-sm text-muted-foreground">Buyer</p>
              <p className="font-medium mt-1">
                {order.buyer ? `${order.buyer.name} (${order.buyer.email})` : "Unknown buyer"}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Product</p>
              <p className="font-medium mt-1">
                {order.product?.title ?? "Unknown product"}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total</p>
              <p className="font-medium mt-1">
                {formatPriceCents(order.amountCents)}
              </p>
            </div>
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
                  ? "bg-primary/80 text-primary"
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

          {order.product && (
            <div className="mt-6">
              <p className="text-sm text-muted-foreground">Product details</p>
              <h3 className="font-medium mt-1">{order.product?.title}</h3>
              <p className="text-xs text-muted-foreground truncate" style={{ maxWidth: 300 }}>
                {order.product?.summary}
              </p>
              {order.product?.tags?.length && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Tags: {order.product.tags.join(", ")}
                </p>
              )}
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

          {/* Status update form for seller/admin */}
          {user.role === "seller" || user.role === "admin" ? (
            <div className="mt-8 pt-6 border-t border-line">
              <p className="text-sm text-muted-foreground">Update fulfillment status</p>
              {user.role === "seller" && !sellerCanChangePayment && (
                <p className="mt-2 text-sm text-muted-foreground">
                  ⚠️ Payment status is protected — only the webhook may set payment status.
                </p>
              )}
              {user.role !== "seller" || (user.role === "seller" && sellerCanUpdateStatus)}
              {false ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const statusSelect = document.querySelector(
                      'select[name="status"]',
                    ) as HTMLSelectElement | null;
                    if (statusSelect && !sellerCanChangePayment) {
                      alert(
                        "Sellers cannot change payment status. Use only fulfillment statuses: pending, shipped, out_for_delivery, delivered, cancelled.",
                      );
                      return;
                    }
                    if (statusSelect && order) {
                      const newStatus = statusSelect.value;
                      // Trigger the status update via API
                      apiFetch(`/api/buyer/seller/orders/${order._id}/status`, {
                        method: "PATCH",
                        headers: {
                          "Content-Type": "application/json",
                        },
                        body: JSON.stringify({ status: newStatus }),
                      })
                        .then((res) => {
                          if (!res.ok) {
                            return res.json().then((data) => {
                              throw new Error(data.error ?? "Failed to update status");
                            });
                          }
                          setMessage("Status updated successfully.");
                          router.refresh();
                        })
                        .catch((err) => {
                          setError(err instanceof Error ? err.message : "Failed to update status");
                        });
                    }
                  }}
                >
                  <select name="status" disabled={!canUpdateStatus}>
                    <option value="pending">Pending</option>
                    <option value="shipped">Shipped</option>
                    <option value="out_for_delivery">Out for delivery</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                  <div className="mt-4">
                    <Button type="submit" disabled={!canUpdateStatus}>
                      {canUpdateStatus ? "Update status" : "Invalid status transition"}
                    </Button>
                    {!sellerCanChangePayment && (
                      <p className="mt-2 text-xs text-muted-foreground">
                        Sellers cannot change payment status
                      </p>
                    )}
                  </div>
                </form>
              ) : null}
            </div>
          ) : (
            <div className="mt-8 pt-6 border-t border-line text-muted-foreground">
              <p className="text-sm">
                Status management is for sellers and admins only.
              </p>
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="mt-6 rounded-md border border-destructive/40 px-3 py-2 text-sm text-danger-brand"
            >
              {error}
            </p>
          )}

          {message && (
            <p
              role="status"
              className="mt-6 rounded-md border border-mint/40 px-3 py-2 text-sm text-muted-foreground"
            >
              {message}
            </p>
          )}
        </CardContent>
      </Card>

      <div className="mt-8">
        <Button
          variant="outline"
          onClick={() => router.push(`/seller/orders`)}
        >
          ← Back to orders
        </Button>
      </div>
    </DashboardShell>
  );
}