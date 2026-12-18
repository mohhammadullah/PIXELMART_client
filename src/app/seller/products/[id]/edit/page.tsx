"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useSession } from "@/components/auth/session-provider";
import { SellerProductForm } from "@/components/products/seller-product-form";
import { Button } from "@/components/ui/button";
import type { SellerProductDto } from "@/lib/products";
import { apiFetch } from "@/lib/session";

export default function EditSellerProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { user, loading } = useSession();
  const router = useRouter();

  const [product, setProduct] = useState<SellerProductDto | null>(null);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/sign-in");
      return;
    }
    if (user.status === "blocked") {
      router.replace("/blocked");
      return;
    }
    if (user.role === "buyer") {
      router.replace("/seller/apply");
      return;
    }
    if (user.role === "admin") {
      router.replace("/admin/products");
      return;
    }

    let active = true;
    void (async () => {
      const response = await apiFetch(`/api/seller/products/${id}`);
      const data = (await response.json()) as { product?: SellerProductDto; error?: string };
      if (!active) return;
      if (!response.ok || !data.product) {
        setError(data.error ?? "Product not found or you do not own this listing.");
      } else {
        setProduct(data.product);
      }
      setFetching(false);
    })();
    return () => {
      active = false;
    };
  }, [loading, user, router, id]);

  if (loading || (user?.role === "seller" && fetching)) {
    return (
      <div className="page-shell py-16">
        <div className="h-6 w-48 animate-pulse rounded bg-muted-surface" />
        <div className="mt-6 h-96 max-w-3xl animate-pulse rounded-xl bg-muted-surface" />
      </div>
    );
  }

  if (!user || user.role !== "seller") return null;

  return (
    <div className="page-shell py-16">
      <div className="mb-8">
        <Link
          href="/seller"
          className="inline-flex min-h-11 items-center text-sm font-medium text-primary"
        >
          ← Seller workspace
        </Link>
        <h1 className="mt-2 text-title">Edit product</h1>
      </div>

      {error || !product ? (
        <div role="alert" className="max-w-xl rounded-xl border border-destructive/40 bg-surface p-6">
          <p className="text-sm text-danger-brand">{error ?? "Unable to load this product."}</p>
          <Button asChild variant="outline" size="sm" className="mt-4">
            <Link href="/seller">Back to seller workspace</Link>
          </Button>
        </div>
      ) : (
        <SellerProductForm mode="edit" initialProduct={product} />
      )}
    </div>
  );
}
