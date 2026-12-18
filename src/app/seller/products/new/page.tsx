"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useSession } from "@/components/auth/session-provider";
import { SellerProductForm } from "@/components/products/seller-product-form";

export default function NewSellerProductPage() {
  const { user, loading } = useSession();
  const router = useRouter();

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
    }
  }, [loading, user, router]);

  if (loading) {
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
        <h1 className="mt-2 text-title">Create a digital product</h1>
        <p className="mt-2 max-w-prose text-sm text-muted-foreground">
          Attach your deliverable file, set pricing, and save as a draft or submit for
          moderation review.
        </p>
      </div>

      <SellerProductForm mode="create" />
    </div>
  );
}
