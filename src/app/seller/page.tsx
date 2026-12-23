"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Package, PlusCircle } from "lucide-react";

import { useSession } from "@/components/auth/session-provider";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  type ProductStatus,
  type SellerProductDto,
  formatPriceCents,
} from "@/lib/products";
import { apiFetch } from "@/lib/session";

type SellerApplication = {
  id: string;
  businessName: string;
  businessDescription: string;
  status: "pending" | "approved" | "rejected";
  decidedAt?: string | null;
  createdAt: string;
};

type SellerOverview = {
  financials: {
    grossSalesCents: number;
    platformCommissionCents: number;
    sellerEarningsCents: number;
    paidOrders: number;
  };
  orders: { total: number; paid: number };
};

const PRODUCT_STATUS_BADGE: Record<ProductStatus, { label: string; className: string }> = {
  draft: { label: "Draft", className: "bg-muted-surface text-ink" },
  pending: { label: "Pending review", className: "bg-amber/20 text-ink" },
  approved: { label: "Approved", className: "bg-mint/15 text-ink" },
  rejected: { label: "Rejected", className: "bg-destructive/10 text-destructive" },
};

function formatDate(value: string | null | undefined): string {
  if (!value) return "";
  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function SellerWorkspacePage() {
  const { user, loading } = useSession();
  const router = useRouter();

  const [application, setApplication] = useState<SellerApplication | null>(null);
  const [products, setProducts] = useState<SellerProductDto[]>([]);
  const [overview, setOverview] = useState<SellerOverview | null>(null);
  const [workspaceLoading, setWorkspaceLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadWorkspace = useCallback(async () => {
    setWorkspaceLoading(true);
    setError(null);
    const [appRes, productsRes, overviewRes] = await Promise.all([
      apiFetch("/api/seller-applications/me"),
      apiFetch("/api/seller/products"),
      apiFetch("/api/seller/analytics/overview"),
    ]);
    if (appRes.ok) {
      const appData = (await appRes.json()) as { application: SellerApplication | null };
      setApplication(appData.application);
    }
    if (productsRes.ok) {
      const prodData = (await productsRes.json()) as { products: SellerProductDto[] };
      setProducts(prodData.products);
    } else {
      const errData = (await productsRes.json()) as { error?: string };
      setError(errData.error ?? "Could not load your products.");
    }
    if (overviewRes.ok) {
      setOverview((await overviewRes.json()) as SellerOverview);
    }
    setWorkspaceLoading(false);
  }, []);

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
      router.replace("/admin/applications");
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadWorkspace();
  }, [loading, user, router, loadWorkspace]);

  async function submitForReview(id: string) {
    setBusyId(id);
    setError(null);
    setMessage(null);
    const response = await apiFetch(`/api/seller/products/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ submitForReview: true }),
    });
    const data = (await response.json()) as { error?: string };
    setBusyId(null);
    if (!response.ok) {
      setError(data.error ?? "Could not submit product for review.");
      return;
    }
    setMessage("Product submitted for moderation review.");
    await loadWorkspace();
  }

  async function deleteProduct(id: string) {
    setBusyId(id);
    setError(null);
    setMessage(null);
    const response = await apiFetch(`/api/seller/products/${id}`, {
      method: "DELETE",
    });
    const data = (await response.json()) as { error?: string };
    setBusyId(null);
    setConfirmDeleteId(null);
    if (!response.ok) {
      setError(data.error ?? "Could not delete product.");
      return;
    }
    setMessage("Product deleted.");
    await loadWorkspace();
  }

  if (loading || workspaceLoading || !user || user.role !== "seller") {
    return (
      <div className="dashboard-shell py-16" aria-busy="true" aria-label="Loading seller workspace">
        <div className="h-5 w-40 animate-pulse rounded bg-muted-surface" />
        <div className="mt-6 h-10 w-72 animate-pulse rounded bg-muted-surface" />
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          <div className="h-28 animate-pulse rounded-xl bg-muted-surface" />
          <div className="h-28 animate-pulse rounded-xl bg-muted-surface" />
          <div className="h-28 animate-pulse rounded-xl bg-muted-surface" />
        </div>
      </div>
    );
  }

  const storeName = application?.businessName ?? "Your store";
  const approvedCount = products.filter((p) => p.status === "approved").length;
  const pendingCount = products.filter((p) => p.status === "pending").length;

  return (
    <DashboardShell
      role="seller"
      eyebrow="Seller workspace"
      title={storeName}
      description="Your listings, moderation status, and earnings from real orders."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/seller/orders">Orders</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/seller/analytics">Analytics</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/seller/products/new" className="gap-2">
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              Add product
            </Link>
          </Button>
        </div>
      }
    >
      {error ? (
        <p
          role="alert"
          className="rounded-md border border-destructive/40 px-3 py-2 text-sm text-danger-brand"
        >
          {error}
        </p>
      ) : null}
      {message ? (
        <p
          role="status"
          className="rounded-md border border-mint/40 px-3 py-2 text-sm text-muted-foreground"
        >
          {message}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total listings</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-display text-3xl font-semibold tabular-nums text-ink">{products.length}</p>
            <p className="mt-1 text-xs text-muted-foreground">{approvedCount} live · {pendingCount} in review</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Paid orders</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-display text-3xl font-semibold tabular-nums text-ink">
              {overview?.financials.paidOrders ?? 0}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{overview?.orders.total ?? 0} orders total</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Gross sales</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-display text-3xl font-semibold tabular-nums text-ink">
              {formatPriceCents(overview?.financials.grossSalesCents ?? 0)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {(overview?.financials.paidOrders ?? 0) === 0 ? "No earnings yet" : "From paid orders"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Net earnings</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-display text-3xl font-semibold tabular-nums text-ink">
              {formatPriceCents(overview?.financials.sellerEarningsCents ?? 0)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              After {formatPriceCents(overview?.financials.platformCommissionCents ?? 0)} platform fee (10%)
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-8">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>Products</CardTitle>
            <CardDescription>
              Manage your listings and their moderation status.
            </CardDescription>
          </div>
          <Button asChild variant="outline" size="sm" className="gap-1">
            <Link href="/seller/analytics">
              View analytics <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {products.length === 0 ? (
            <div className="rounded-lg border border-dashed border-line bg-muted-surface/40 p-8 text-center">
              <Package className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium text-ink">No products yet</p>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                Upload a digital deliverable file to create your first listing and submit it
                for moderation.
              </p>
            </div>
          ) : (
            <div
              role="region"
              aria-label="Your products"
              tabIndex={0}
              className="overflow-x-auto"
            >
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-xs font-medium text-muted-foreground">
                    <th className="pb-3 pr-4">Product</th>
                    <th className="pb-3 pr-4">Category</th>
                    <th className="pb-3 pr-4">Price</th>
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((product) => {
                    const statusStyle = PRODUCT_STATUS_BADGE[product.status];
                    const isBusy = busyId === product.id;
                    return (
                      <tr
                        key={product.id}
                        className="border-b border-line transition-colors hover:bg-muted-surface"
                      >
                        <td className="py-4 pr-4">
                          <div className="font-medium text-ink">{product.title}</div>
                          <div className="mt-0.5 text-xs text-muted-foreground">
                            {product.file?.originalName ?? "Private file attached"}
                          </div>
                          {product.status === "rejected" && product.moderationReason ? (
                            <p className="mt-1 text-xs text-danger-brand">
                              Reason: {product.moderationReason}
                            </p>
                          ) : null}
                        </td>
                        <td className="py-4 pr-4 text-muted-foreground">
                          {product.category?.name ?? "—"}
                        </td>
                        <td className="py-4 pr-4 font-mono tabular-nums">
                          {formatPriceCents(product.priceCents)}
                        </td>
                        <td className="py-4 pr-4">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusStyle.className}`}
                          >
                            {statusStyle.label}
                          </span>
                        </td>
                        <td className="py-4 text-right">
                          <div className="flex flex-wrap items-center justify-end gap-2">
                            {product.status === "approved" ? (
                              <Button asChild variant="ghost" size="sm">
                                <Link href={`/products/${product.slug}`}>View</Link>
                              </Button>
                            ) : null}
                            {(product.status === "draft" || product.status === "rejected") ? (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={isBusy}
                                onClick={() => void submitForReview(product.id)}
                              >
                                {isBusy ? "Submitting…" : "Submit"}
                              </Button>
                            ) : null}
                            <Button asChild variant="outline" size="sm">
                              <Link href={`/seller/products/${product.id}/edit`}>Edit</Link>
                            </Button>
                            {confirmDeleteId === product.id ? (
                              <>
                                <Button
                                  type="button"
                                  variant="destructive"
                                  size="sm"
                                  disabled={isBusy}
                                  onClick={() => void deleteProduct(product.id)}
                                >
                                  {isBusy ? "Deleting…" : "Confirm delete"}
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  disabled={isBusy}
                                  onClick={() => setConfirmDeleteId(null)}
                                >
                                  Cancel
                                </Button>
                              </>
                            ) : (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={isBusy}
                                onClick={() => setConfirmDeleteId(product.id)}
                              >
                                Delete
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Store profile</CardTitle>
            <CardDescription>
              {application
                ? `Approved ${formatDate(application.decidedAt ?? application.createdAt)} · Applied ${formatDate(application.createdAt)}`
                : "Your approved seller profile."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground whitespace-pre-wrap">
              {application?.businessDescription ?? "No store profile on file for this account."}
            </p>
            <Button asChild variant="outline" size="sm">
              <Link href="/seller/apply">Review application</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Account</CardTitle>
            <CardDescription>Seller identity on PixelMart.</CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="flex flex-col gap-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Signed in as</dt>
                <dd className="font-medium wrap-anywhere">{user.email}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Role</dt>
                <dd className="font-medium capitalize">{user.role}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Application status</dt>
                <dd className="font-medium capitalize">{application?.status ?? "approved"}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
