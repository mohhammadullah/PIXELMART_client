"use client";

import { Fragment, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { useSession } from "@/components/auth/session-provider";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiFetch } from "@/lib/session";

type ReviewRow = {
  id: string;
  reviewerName: string;
  reviewerEmail?: string;
  productName: string;
  rating: number;
  title?: string;
  comment: string;
  status: string;
  moderationReason?: string | null;
  moderatedAt?: string | null;
  createdAt?: string | null;
};

const STATUS_OPTIONS = ["", "approved", "pending", "rejected", "removed"] as const;

function fmtDate(v?: string | null): string {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleString();
}

export default function AdminReviewsPage() {
  const { user, loading } = useSession();
  const router = useRouter();
  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [status, setStatus] = useState<string>("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (status) params.set("status", status);
      if (search.trim()) params.set("search", search.trim());
      const res = await apiFetch(`/api/admin/reviews?${params.toString()}`);
      const data = (await res.json()) as { reviews?: ReviewRow[]; total?: number; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not load reviews.");
        setReviews([]);
        setTotal(0);
        return;
      }
      setReviews(Array.isArray(data.reviews) ? data.reviews : []);
      setTotal(typeof data.total === "number" ? data.total : 0);
    } catch {
      setError("Could not load reviews.");
      setReviews([]);
      setTotal(0);
    } finally {
      setBusy(false);
    }
  }, [page, limit, status, search]);

  useEffect(() => {
    if (loading) return;
    if (!user || user.role !== "admin") {
      router.replace("/account");
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [loading, user, router, load]);

  async function moderate(id: string) {
    const trimmed = reason.trim();
    if (trimmed.length < 3) {
      setError("A moderation reason (at least 3 characters) is required before removing a review.");
      return;
    }
    const confirmed = window.confirm("Remove this review for violating platform rules? This action will be recorded with your moderation reason.");
    if (!confirmed) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await apiFetch(`/api/admin/reviews/${id}/moderation`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "remove", reason: trimmed }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not remove review.");
        return;
      }
      setMessage("Review removed and moderation reason recorded.");
      setOpenId(null);
      setReason("");
      await load();
    } catch {
      setError("Could not remove review.");
    } finally {
      setSaving(false);
    }
  }

  const pages = Math.max(1, Math.ceil(total / limit));

  return (
    <DashboardShell
      role="admin"
      eyebrow="Moderation"
      title="Reviews"
      description="Review customer feedback across products. Removal requires a moderation reason and records moderation metadata."
    >
      {error ? <p role="alert" className="mb-4 rounded-md border border-destructive/40 px-3 py-2 text-sm text-danger-brand">{error}</p> : null}
      {message ? <p role="status" className="mb-4 rounded-md border border-mint/40 px-3 py-2 text-sm text-muted-foreground">{message}</p> : null}
      <Card className="max-w-6xl">
        <CardHeader className="flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle>All reviews</CardTitle>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setPage(1); setSearch(searchInput); }}>
              <Input aria-label="Search reviews by reviewer email or product name" placeholder="Reviewer email or product name" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} className="h-9 w-full sm:w-72" />
              <Button type="submit" variant="outline" size="sm">Search</Button>
            </form>
            <select aria-label="Filter reviews by status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="h-9 rounded-md border border-input bg-surface px-2 py-1 text-sm text-ink">
              {STATUS_OPTIONS.map((s) => <option key={s || "all"} value={s}>{s ? s : "All statuses"}</option>)}
            </select>
          </div>
        </CardHeader>
        <CardContent>
          <p className="mb-3 text-xs text-muted-foreground">{total} review{total === 1 ? "" : "s"} across {pages} page{pages === 1 ? "" : "s"}.</p>
          {busy ? (
            <div className="p-5"><div className="h-5 w-40 animate-pulse rounded bg-muted-surface" /></div>
          ) : reviews.length === 0 ? (
            <div className="p-10 text-center text-sm text-muted-foreground">No reviews found.</div>
          ) : (
            <div role="region" aria-label="Reviews" tabIndex={0} className="min-w-0 max-w-full overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-xs font-medium text-muted-foreground">
                    <th className="pb-3 pr-4">Reviewer</th>
                    <th className="pb-3 pr-4">Product</th>
                    <th className="pb-3 pr-4">Rating</th>
                    <th className="pb-3 pr-4">Comment</th>
                    <th className="pb-3 pr-4">Date</th>
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {reviews.map((r) => (
                    <Fragment key={r.id}>
                      <tr className="border-b border-line hover:bg-muted-surface transition-colors">
                        <td className="py-4 pr-4"><div className="font-medium">{r.reviewerName}</div><div className="text-xs text-muted-foreground">{r.reviewerEmail ?? ""}</div></td>
                        <td className="py-4 pr-4 text-muted-foreground">{r.productName}</td>
                        <td className="py-4 pr-4 font-mono tabular-nums">{r.rating}/5</td>
                        <td className="py-4 pr-4 max-w-xs truncate" title={r.comment}>{r.comment || "—"}</td>
                        <td className="py-4 pr-4 text-muted-foreground">{fmtDate(r.createdAt)}</td>
                        <td className="py-4 pr-4"><span className="inline-flex rounded-full bg-muted-surface px-2 py-0.5 text-xs font-medium">{r.status}</span></td>
                        <td className="py-4 text-right">
                          <Button variant={openId === r.id ? "default" : "outline"} size="sm" disabled={r.status === "removed"} onClick={() => { setOpenId(openId === r.id ? null : r.id); setReason(""); setError(null); }}>
                            {r.status === "removed" ? "Removed" : openId === r.id ? "Close" : "Review"}
                          </Button>
                        </td>
                      </tr>
                      {openId === r.id ? (
                        <tr className="border-b border-line"><td colSpan={7} className="bg-muted-surface/60 px-4 py-4 text-sm">
                          <div className="grid gap-2 sm:grid-cols-2">
                            <div><span className="text-muted-foreground">Reviewer:</span> {r.reviewerName} ({r.reviewerEmail ?? "—"})</div>
                            <div><span className="text-muted-foreground">Product:</span> {r.productName}</div>
                            <div><span className="text-muted-foreground">Rating:</span> {r.rating}/5</div>
                            <div><span className="text-muted-foreground">Date:</span> {fmtDate(r.createdAt)}</div>
                          </div>
                          <p className="mt-2 text-sm"><span className="text-muted-foreground">Comment:</span> {r.comment || "—"}</p>
                          {r.moderationReason ? <p className="mt-2 text-xs text-muted-foreground">Moderation reason: {r.moderationReason}</p> : null}
                          {r.status !== "removed" ? (
                            <div className="mt-4 max-w-xl space-y-2">
                              <label htmlFor={`reason-${r.id}`} className="text-sm font-medium">Moderation reason (required)</label>
                              <textarea id={`reason-${r.id}`} value={reason} onChange={(e) => setReason(e.target.value)} rows={2} maxLength={500} className="flex w-full rounded-md border border-input bg-surface px-3 py-2 text-sm text-ink" placeholder="Explain why this review violates platform rules." />
                              <div className="flex gap-2">
                                <Button variant="destructive" size="sm" disabled={saving} onClick={() => void moderate(r.id)}>{saving ? "Removing…" : "Remove review"}</Button>
                                <Button variant="ghost" size="sm" disabled={saving} onClick={() => { setOpenId(null); setReason(""); }}>Cancel</Button>
                              </div>
                            </div>
                          ) : null}
                        </td></tr>
                      ) : null}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
        {pages > 1 ? (
          <CardFooter className="border-t border-line pt-4 pb-6"><div className="flex w-full items-center justify-between"><p className="text-xs text-muted-foreground">Page {page} of {pages}</p><div className="flex items-center gap-2"><Button variant="outline" size="sm" disabled={page === 1 || busy} onClick={() => setPage(page - 1)}>Prev</Button><Button variant="outline" size="sm" disabled={page >= pages || busy} onClick={() => setPage(page + 1)}>Next</Button></div></div></CardFooter>
        ) : null}
      </Card>
    </DashboardShell>
  );
}
