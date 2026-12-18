"use client";

import { Fragment, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useSession } from "@/components/auth/session-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { apiFetch } from "@/lib/session";

type ApplicationStatus = "pending" | "approved" | "rejected";

type ApplicationRow = {
  id: string;
  userId: string;
  applicantName: string | null;
  applicantEmail: string | null;
  businessName: string;
  businessDescription: string;
  status: ApplicationStatus;
  reason: string | null;
  decidedAt: string | null;
  createdAt: string;
};

type ListResponse = {
  applications: ApplicationRow[];
  total: number;
  page: number;
  limit: number;
};

type StatusFilter = "" | ApplicationStatus;

const STATUS_STYLES: Record<ApplicationStatus, string> = {
  pending: "bg-amber/20 text-ink",
  approved: "bg-mint/15 text-ink",
  rejected: "bg-destructive/10 text-destructive",
};

function formatDate(value: string | null): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function AdminApplicationsPage() {
  const { user, loading } = useSession();
  const router = useRouter();

  const [applications, setApplications] = useState<ApplicationRow[]>([]);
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

  const loadApplications = useCallback(async () => {
    setBusy(true);
    setError(null);
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (statusFilter) params.set("status", statusFilter);
    const response = await apiFetch(`/api/admin/seller-applications?${params.toString()}`);
    const data = (await response.json()) as ListResponse & { error?: string };
    if (!response.ok) {
      setError(data.error ?? "Could not load applications.");
      setBusy(false);
      return;
    }
    setApplications(data.applications);
    setTotal(data.total);
    setBusy(false);
  }, [page, limit, statusFilter]);

  useEffect(() => {
    // Wait for the session to resolve; redirecting on the initial null user
    // would bounce admins to /account before their role is known.
    if (loading) return;
    if (!user || user.role !== "admin") {
      router.replace("/account");
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadApplications();
  }, [loading, user, router, loadApplications]);

  async function decide(id: string, decision: "approve" | "reject") {
    if (decision === "reject" && reviewReason.trim().length === 0) {
      setError("Add a short reason before rejecting — applicants see it on their page.");
      return;
    }
    setSaving(true);
    setError(null);
    setMessage(null);

    const response = await apiFetch(`/api/admin/seller-applications/${id}/decision`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        decision,
        ...(reviewReason.trim() ? { reason: reviewReason.trim() } : {}),
      }),
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) {
      setError(data.error ?? `Could not ${decision} the application.`);
      setSaving(false);
      return;
    }

    setMessage(decision === "approve" ? "Application approved." : "Application rejected.");
    setReviewingId(null);
    setReviewReason("");
    setSaving(false);
    await loadApplications();
  }

  const pages = Math.ceil(total / limit);

  return (
    <div className="page-shell py-16">
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">Moderation</p>
          <h1 className="mt-1 text-title">Seller applications</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {total} application{total !== 1 ? "s" : ""} across {pages} page
            {pages !== 1 ? "s" : ""}. Decisions are final — an applicant cannot edit after
            a decision.
          </p>
        </div>
        <Link
          href="/admin/users"
          className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary"
        >
          ← User management
        </Link>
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
        <p role="status" className="mb-6 max-w-2xl rounded-md border border-mint/40 px-3 py-2 text-sm text-muted-foreground">
          {message}
        </p>
      ) : null}

      <Card className="max-w-4xl">
        <CardHeader className="flex-row items-center justify-between gap-3">
          <CardTitle>All applications</CardTitle>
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
            </select>
          </label>
        </CardHeader>
        <CardContent>
          {busy ? (
            <div className="p-5">
              <div className="h-5 w-40 animate-pulse rounded bg-muted-surface" />
            </div>
          ) : applications.length === 0 ? (
            <div className="p-10 text-center text-sm text-muted-foreground">
              No applications match this filter.
            </div>
          ) : (
            <div
              role="region"
              aria-label="Seller applications"
              tabIndex={0}
              className="overflow-x-auto"
            >
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-xs font-medium text-muted-foreground">
                    <th className="pb-3">Business</th>
                    <th className="pb-3">Applicant</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3">Submitted</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {applications.map((application) => (
                    <Fragment key={application.id}>
                      <tr
                        className="border-b border-line transition-colors hover:bg-muted-surface"
                      >
                        <td className="py-4 text-sm font-medium">{application.businessName}</td>
                        <td className="py-4 text-sm text-muted-foreground">
                          {application.applicantName ?? "—"}
                          <span className="block text-xs">{application.applicantEmail ?? ""}</span>
                        </td>
                        <td className="py-4 text-sm">
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[application.status]}`}
                          >
                            {application.status}
                          </span>
                        </td>
                        <td className="py-4 text-sm text-muted-foreground">
                          {formatDate(application.createdAt)}
                        </td>
                        <td className="py-4 text-right">
                          <Button
                            type="button"
                            variant={reviewingId === application.id ? "default" : "outline"}
                            size="sm"
                            disabled={saving}
                            onClick={() => {
                              setReviewingId(
                                reviewingId === application.id ? null : application.id,
                              );
                              setReviewReason("");
                              setError(null);
                            }}
                          >
                            {reviewingId === application.id ? "Close" : "Review"}
                          </Button>
                        </td>
                      </tr>
                      {reviewingId === application.id ? (
                        <tr className="border-b border-line">
                          <td colSpan={5} className="bg-muted-surface/60 px-4 py-5">
                            <div className="flex flex-col gap-4">
                              <div>
                                <p className="text-xs font-medium text-muted-foreground">
                                  What they want to sell
                                </p>
                                <p className="mt-1 max-w-2xl text-sm whitespace-pre-wrap">
                                  {application.businessDescription}
                                </p>
                              </div>
                              <div className="flex flex-col gap-2">
                                <label
                                  htmlFor={`reason-${application.id}`}
                                  className="text-sm font-medium"
                                >
                                  Reason{" "}
                                  <span className="font-normal text-muted-foreground">
                                    (required to reject, optional to approve)
                                  </span>
                                </label>
                                <textarea
                                  id={`reason-${application.id}`}
                                  name="reason"
                                  rows={3}
                                  maxLength={500}
                                  value={reviewReason}
                                  onChange={(event) => setReviewReason(event.target.value)}
                                  disabled={saving}
                                  placeholder="Looks good — approved."
                                  className="flex w-full max-w-2xl rounded-md border border-input bg-surface px-3 py-2 text-ink placeholder:text-muted disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
                                />
                              </div>
                              <div className="flex flex-wrap gap-3">
                                <Button
                                  type="button"
                                  size="sm"
                                  disabled={saving}
                                  onClick={() => void decide(application.id, "approve")}
                                >
                                  {saving ? "Saving…" : "Approve"}
                                </Button>
                                <Button
                                  type="button"
                                  variant="destructive"
                                  size="sm"
                                  disabled={saving}
                                  onClick={() => void decide(application.id, "reject")}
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
        {pages > 1 && (
          <CardFooter className="border-t border-line pt-4 pb-6">
            <div className="flex w-full items-center justify-between">
              <p className="text-xs text-muted-foreground">
                Page {page} of {pages}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="shrink-0"
                  disabled={page === 1 || busy}
                  onClick={() => setPage(page - 1)}
                >
                  Prev
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="shrink-0"
                  disabled={page === pages || busy}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          </CardFooter>
        )}
      </Card>
    </div>
  );
}
