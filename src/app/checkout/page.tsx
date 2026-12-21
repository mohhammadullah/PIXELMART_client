"use client";

import { useState, useEffect } from "react";
import { apiFetch } from "@/lib/session";
import { formatPriceCents } from "@/lib/products";
import { useRouter } from "next/navigation";

type OrderDto = {
  _id: string;
  buyerId: string;
  sellerId: string;
  productId: string;
  amountCents: number;
  commissionCents: number;
  sellerShareCents: number;
  status: string;
  stripeCheckoutSessionId?: string;
  createdAt: Date;
  updatedAt: Date;
};

export default function CheckoutPage() {
  const [order, setOrder] = useState<OrderDto | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  // Fetch the current buyer's active order (pending order)
  useEffect(() => {
    async function fetchOrder() {
      try {
        const response = await apiFetch("/api/buyer/orders");
        if (response.status === 401) {
          router.replace("/sign-in");
          return;
        }
        if (!response.ok) throw new Error("Failed to fetch orders");
        const data = await response.json();
        const pendingOrders = data.orders.filter(
          (o: { status: string }) => o.status === "pending"
        );
        setOrder(pendingOrders[0]);
        setCreating(false);
      } catch (err: unknown) {
        setError(
          err instanceof Error ? err.message : "Failed to fetch orders"
        );
        setCreating(false);
      }
    }

    fetchOrder();
  }, [router]);

  // Check for success/cancel from URL query params (client-only)
  const hasSessionId = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("session_id");
  const sessionStatus = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("status") : null;

  useEffect(() => {
    // Show success or cancel status, then redirect after 3s
    if (hasSessionId) {
      const timer = setTimeout(() => {
        router.push("/");
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [hasSessionId, router]);

      if (error) {
    return (
      <div role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 text-destructive p-6 mb-6">
        <p className="text-sm">{error}</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="p-6">
        No active order found. <button onClick={() => router.push("/")} className="underline">
          Go to home
        </button>
      </div>
    );
  }

  // If we have a session ID from redirect, show result
  if (hasSessionId) {
    return (
      <div className="max-w-2xl mx-auto p-6">
        <h1 className="text-2xl font-bold mb-6">Checkout Result</h1>

        {sessionStatus === "payment_success" ? (
          <div role="alert" className="rounded-xl border border-green-500 bg-green-100 text-green-900 p-4 mb-6 rounded">
            <h2 className="font-bold text-lg">Payment Successful!</h2>
            <p>Your payment has been received. Thank you for your purchase!</p>
          </div>
        ) : (
          <div role="alert" className="rounded-xl border border-red-500 bg-red-100 text-red-900 p-4 mb-6 rounded">
            <h2 className="font-bold text-lg">Payment Cancelled</h2>
            <p>Your payment was cancelled. No charges were made.</p>
          </div>
        )}

        <button onClick={() => router.push("/")} className="mt-4 inline-block px-4 py-2 bg-primary text-white rounded hover:bg-primary-dark transition-colors">
          Return to home
        </button>
      </div>
    );
  }

  async function handlePayClick() {
    setCreating(true);
    setError(null);

    try {
      const response = await apiFetch("/api/buyer/checkout/create-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          productId: order!.productId,
          amountCents: order!.amountCents,
        }),
      });

      if (!response.ok) {
        const errData = (await response.json()) as {
          error?: string;
        };
        throw new Error(errData.error ?? "Failed to create checkout session");
      }

      const data = await response.json();
      // Redirect to Stripe Checkout
      window.location.href = data.url ?? "/checkout/success";
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to create checkout session"
      );
      setCreating(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Checkout</h1>

      <div className="border rounded-lg p-6 mb-6">
        <h2 className="text-xl font-semibold mb-4">Order Summary</h2>

        <div className="space-y-4">
          <div>
            <p className="font-medium">Product</p>
            <p className="mt-1">Product {order.productId}</p>
          </div>

          <div>
            <p className="font-medium">Price</p>
            <p className="mt-1">{formatPriceCents(order.amountCents)} ({order.amountCents}¢)</p>
          </div>

          <div>
            <p className="font-medium">Commission (10%)</p>
            <p className="mt-1">{formatPriceCents(order.commissionCents)} ({order.commissionCents}¢ — platform share)</p>
          </div>

          <div>
            <p className="font-medium">Seller Share (90%)</p>
            <p className="mt-1">{formatPriceCents(order.sellerShareCents)} ({order.sellerShareCents}¢ — seller share)</p>
          </div>
        </div>
      </div>

      <div className="border rounded-lg p-6">
        <h2 className="text-xl font-semibold mb-4">Payment</h2>

        <p className="font-medium mb-4">Final Amount</p>
        <p className="text-2xl font-bold">{formatPriceCents(order.amountCents)}</p>

        <button
          onClick={handlePayClick}
          className="w-full py-3 px-4 mt-4 bg-primary text-white rounded hover:bg-primary-dark transition-colors"
          disabled={creating}
        >
          {creating ? "Creating checkout session..." : "Pay with Card"}
        </button>
      </div>
    </div>
  );
}