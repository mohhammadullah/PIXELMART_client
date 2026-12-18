"use client";

import { Fragment, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useSession } from "@/components/auth/session-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import {
  type ProductStatus,
  type SellerProductDto,
  formatBytes,
  formatMimeLabel,
  formatPriceCents,
} from "@/lib/products";
import { apiFetch } from "@/lib/session";

type StatusFilter = "" | ProductStatus;

const STATUS_STYLES: Record<ProductStatus, string> = {
  draft: "bg-muted-surface text-ink",
  pending: "bg-amber/20 text-ink",
  approved: "bg-mint/15 text-ink",
  rejected: "bg-destructive/10 text-destructive",
};

export default function AdminProductsPage() {
  const { user, loading } = useSession();
  const router = useRouter();

  const [products, setProducts] = useState<SellerProductDto[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("");
  const [busy, setBusy] = useState(false);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [reviewReason, setReviewReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadProducts = useCallback(async () => {
    setBusy(true);
    setError(null);
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (statusFilter) params.set("status", statusFilter);
    const response = await apiFetch(`/api/admin/products?${params.toString()}`);
    const data = (await response.json()) as {
      products?: SellerProductDto[];
      total?: number;
      error?: string;
    };
    if (!response.ok) {
      setError(data.error ?? "Could not load products.");
      setBusy(false);
      return;
    }
    setProducts(data.products ?? []);
    setTotal(data.total ?? 0);
    setBusy(false);
  }, [page, limit, statusFilter]);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/sign-in");
      return;
    }
    if (user.role !== "admin") {
      router.replace("/account");
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadProducts();
  }, [loading, user, router, loadProducts]);

  async function moderate(id: string, decision: "approve" | "reject") {
    if (decision === "reject" && reviewReason.trim().length === 0) {
      setError("Add a short reason before rejecting — sellers see it in their workspace.");
      return;
    }
    setSaving(true);
    setError(null);
    setMessage(null);

    const response = await apiFetch(`/api/admin/products/${id}/moderation`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        decision,
        ...(reviewReason.trim() ? { reason: reviewReason.trim() } : {}),
      }),
    });
    const data = (await response.json()) as { error?: string };
    setSaving(false);

    if (!response.ok) {
      setError(data.error ?? `Could not ${decision} this product.`);
      return;
    }

    setMessage(decision === "approve" ? "Product approved and published." : "Product rejected.");
    setReviewingId(null);
    setReviewReason("");
    await loadProducts();
  }

  const pages = Math.ceil(total / limit);

  return (
    <div className="page-shell py-16">
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">Moderation</p>
          <h1 className="mt-1 text-title">Product moderation</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {total} product{total === 1 ? "" : "s"} across {Math.max(1, pages)} page
            {pages === 1 ? "" : "s"}. Only approved products appear in public discovery.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Link
            href="/admin/applications"
            className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary"
          >
            ← Seller applications
          </Link>
          <Link
            href="/admin/users"
            className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary"
          >
            User management
          </Link>
        </div>
      </div>

      {error ? (
        <p
          role="alert"
          className="mb-6 max-w-2xl rounded-md border border-destructive/40 px-3 py-2 text-sm text-danger-brand"
        >
          {error}
        </p>
      ) : null}
      {message ? (
        <p
          role="status"
          className="mb-6 max-w-2xl rounded-md border border-mint/40 px-3 py-2 text-sm text-muted-foreground"
        >
          {message}
        </p>
      ) : null}

      <Card className="max-w-5xl">
        <CardHeader className="flex-row items-center justify-between gap-3">
          <CardTitle>Submitted products</CardTitle>
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            Status
            <select
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value as StatusFilter);
                setPage(1);
              }}
              className="h-9 rounded-md border border-input bg-surface px-2 py-1 text-sm text-ink"
            >
              <option value="">All</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="draft">Draft</option>
            </select>
          </label>
        </CardHeader>

        <CardContent>
          {busy ? (
            <div className="p-5">
              <div className="h-5 w-40 animate-pulse rounded bg-muted-surface" />
            </div>
          ) : products.length === 0 ? (
            <div className="p-10 text-center text-sm text-muted-foreground">
              No products match this filter.
            </div>
          ) : (
            <div
              role="region"
              aria-label="Submitted products"
              tabIndex={0}
              className="overflow-x-auto"
            >
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-xs font-medium text-muted-foreground">
                    <th className="pb-3 pr-4">Product</th>
                    <th className="pb-3 pr-4">Seller</th>
                    <th className="pb-3 pr-4">Category</th>
                    <th className="pb-3 pr-4">Price</th>
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((product) => (
                    <Fragment key={product.id}>
                      <tr className="border-b border-line transition-colors hover:bg-muted-surface">
                        <td className="py-4 pr-4 font-medium">{product.title}</td>
                        <td className="py-4 pr-4 text-muted-foreground">
                          {product.seller?.storeName ?? product.seller?.name ?? "—"}
                        </td>
                        <td className="py-4 pr-4 text-muted-foreground">
                          {product.category?.name ?? "—"}
                        </td>
                        <td className="py-4 pr-4 font-mono tabular-nums">
                          {formatPriceCents(product.priceCents)}
                        </td>
                        <td className="py-4 pr-4">
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[product.status]}`}
                          >
                            {product.status}
                          </span>
                        </td>
                        <td className="py-4 text-right">
                          <Button
                            type="button"
                            variant={reviewingId === product.id ? "default" : "outline"}
                            size="sm"
                            disabled={saving || product.status === "draft"}
                            onClick={() => {
                              setReviewingId(reviewingId === product.id ? null : product.id);
                              setReviewReason("");
                              setError(null);
                            }}
                          >
                            {product.status === "draft"
                              ? "Draft"
                              : reviewingId === product.id
                                ? "Close"
                                : "Review"}
                          </Button>
                        </td>
                      </tr>
                      {reviewingId === product.id ? (
                        <tr className="border-b border-line">
                          <td colSpan={6} className="bg-muted-surface/60 px-4 py-5">
                            <div className="flex flex-col gap-4">
                              <div>
                                <p className="text-xs font-medium text-muted-foreground">
                                  Summary &amp; deliverable
                                </p>
                                <p className="mt-1 max-w-2xl text-sm">{product.summary}</p>
                                <p className="mt-1 font-mono text-xs text-muted-foreground">
                                  File: {product.file?.originalName ?? "Private deliverable"} (
                                  {formatMimeLabel(product.fileInfo?.mimeType)}
                                  {product.fileInfo ? ` · ${formatBytes(product.fileInfo.sizeBytes)}` : ""})
                                </p>
                              </div>

                              <div className="flex flex-col gap-2">
                                <label
                                  htmlFor={`product-reason-${product.id}`}
                                  className="text-sm font-medium"
                                >
                                  Moderation note{" "}
                                  <span className="font-normal text-muted-foreground">
                                    (required to reject, optional to approve)
                                  </span>
                                </label>
                                <textarea
                                  id={`product-reason-${product.id}`}
                                  aria-label="Moderation note"
                                  name="reason"
                                  rows={2}
                                  maxLength={500}
                                  value={reviewReason}
                                  onChange={(event) => setReviewReason(event.target.value)}
                                  disabled={saving}
                                  placeholder="Deliverable verified and listing copy is clear."
                                  className="flex w-full max-w-2xl rounded-md border border-input bg-surface px-3 py-2 text-ink placeholder:text-muted"
                                />
                              </div>

                              <div className="flex flex-wrap gap-3">
                                <Button
                                  type="button"
                                  size="sm"
                                  disabled={saving}
                                  onClick={() => void moderate(product.id, "approve")}
                                >
                                  {saving ? "Saving…" : "Approve"}
                                </Button>
                                <Button
                                  type="button"
                                  variant="destructive"
                                  size="sm"
                                  disabled={saving}
                                  onClick={() => void moderate(product.id, "reject")}
                                >
                                  {saving ? "Saving…" : "Reject"}
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  disabled={saving}
                                  onClick={() => {
                                    setReviewingId(null);
                                    setReviewReason("");
                                    setError(null);
                                  }}
                                >
                                  Cancel
                                </Button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      ) : null}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>

        {pages > 1 ? (
          <CardFooter className="border-t border-line pt-4 pb-6">
            <div className="flex w-full items-center justify-between">
              <p className="text-xs text-muted-foreground">
                Page {page} of {pages}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page === 1 || busy}
                  onClick={() => setPage(page - 1)}
                >
                  Prev
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page === pages || busy}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          </CardFooter>
        ) : null}
      </Card>
    </div>
  );
}
