"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useSession } from "@/components/auth/session-provider";
import { DashboardShell } from "@/components/layout/dashboard-shell";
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
    <DashboardShell
      role="seller"
      eyebrow="Seller workspace"
      title="Create a digital product"
      description="Attach your deliverable file, set pricing, and save as a draft or submit for moderation review."
    >
      <SellerProductForm mode="create" />
    </DashboardShell>
  );
}
