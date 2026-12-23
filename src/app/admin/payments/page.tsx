"use client";

import { Fragment, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { useSession } from "@/components/auth/session-provider";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatPriceCents } from "@/lib/products";
import { apiFetch } from "@/lib/session";

type PaymentRow = {
  id: string;
  transactionId: string | null;
  orderId: string;
  buyer?: { id: string; name: string; email: string };
  paymentGateway: string;
  amountCents: number;
  paymentStatus: string;
  validationDate?: string | null;
  createdAt?: string | null;
  gatewayValidation?: {
    provider?: string;
    hasCheckoutSession?: boolean;
    hasPaymentIntent?: boolean;
    checkoutSessionIdSuffix?: string | null;
    paymentIntentIdSuffix?: string | null;
    webhookStatusRecorded?: string;
  };
};

const STATUS_OPTIONS = ["", "pending", "paid", "failed", "cancelled", "expired", "shipped", "out_for_delivery", "delivered"] as const;

function fmtDate(v?: string | null): string {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleString();
}

export default function AdminPaymentsPage() {
  const { user, loading } = useSession();
  const router = useRouter();
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [status, setStatus] = useState<string>("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (status) params.set("status", status);
      if (search.trim()) params.set("search", search.trim());
      const res = await apiFetch(`/api/admin/payments?${params.toString()}`);
      const data = (await res.json()) as { payments?: PaymentRow[]; total?: number; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not load payments.");
        setPayments([]);
        setTotal(0);
        return;
      }
      setPayments(Array.isArray(data.payments) ? data.payments : []);
      setTotal(typeof data.total === "number" ? data.total : 0);
    } catch {
      setError("Could not load payments.");
      setPayments([]);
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

  const pages = Math.max(1, Math.ceil(total / limit));

  return (
    <DashboardShell
      role="admin"
      eyebrow="Operations"
      title="Payments"
      description="Read-only payment records derived from verified Stripe/order backend records. Sensitive card and secret data is never shown."
    >
      {error ? <p role="alert" className="mb-4 rounded-md border border-destructive/40 px-3 py-2 text-sm text-danger-brand">{error}</p> : null}
      <Card className="max-w-6xl">
        <CardHeader className="flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle>Payment records</CardTitle>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setPage(1); setSearch(searchInput); }}>
              <Input aria-label="Search by Transaction ID" placeholder="Transaction ID" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} className="h-9 w-full sm:w-72" />
              <Button type="submit" variant="outline" size="sm">Search</Button>
            </form>
            <select aria-label="Filter payments by status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="h-9 rounded-md border border-input bg-surface px-2 py-1 text-sm text-ink">
              {STATUS_OPTIONS.map((s) => <option key={s || "all"} value={s}>{s ? s : "All statuses"}</option>)}
            </select>
          </div>
        </CardHeader>
        <CardContent>
          <p className="mb-3 text-xs text-muted-foreground">{total} payment record{total === 1 ? "" : "s"} across {pages} page{pages === 1 ? "" : "s"}.</p>
          {busy ? (
            <div className="p-5"><div className="h-5 w-40 animate-pulse rounded bg-muted-surface" /></div>
          ) : payments.length === 0 ? (
            <div className="p-10 text-center text-sm text-muted-foreground">No payment records found.</div>
          ) : (
            <div role="region" aria-label="Payments" tabIndex={0} className="min-w-0 max-w-full overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-xs font-medium text-muted-foreground">
                    <th className="pb-3 pr-4">Transaction ID</th>
                    <th className="pb-3 pr-4">Order ID</th>
                    <th className="pb-3 pr-4">Buyer</th>
                    <th className="pb-3 pr-4">Gateway</th>
                    <th className="pb-3 pr-4">Amount</th>
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3 pr-4">Validation date</th>
                    <th className="pb-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <Fragment key={p.id}>
                      <tr className="border-b border-line hover:bg-muted-surface transition-colors">
                        <td className="py-4 pr-4 font-mono text-xs">{p.transactionId ?? "—"}</td>
                        <td className="py-4 pr-4 font-mono text-xs">{p.orderId}</td>
                        <td className="py-4 pr-4"><div className="font-medium">{p.buyer?.name ?? "—"}</div><div className="text-xs text-muted-foreground">{p.buyer?.email ?? ""}</div></td>
                        <td className="py-4 pr-4 capitalize">{p.paymentGateway}</td>
                        <td className="py-4 pr-4 font-mono tabular-nums">{formatPriceCents(p.amountCents ?? 0)}</td>
                        <td className="py-4 pr-4"><span className="inline-flex rounded-full bg-muted-surface px-2 py-0.5 text-xs font-medium">{p.paymentStatus}</span></td>
                        <td className="py-4 pr-4 text-muted-foreground">{fmtDate(p.validationDate)}</td>
                        <td className="py-4 text-right"><Button variant={openId === p.id ? "default" : "outline"} size="sm" onClick={() => setOpenId(openId === p.id ? null : p.id)}>{openId === p.id ? "Close" : "View"}</Button></td>
                      </tr>
                      {openId === p.id ? (
                        <tr className="border-b border-line"><td colSpan={8} className="bg-muted-surface/60 px-4 py-4 text-sm">
                          <div className="grid gap-2 sm:grid-cols-2">
                            <div><span className="text-muted-foreground">Transaction ID:</span> <span className="font-mono text-xs">{p.transactionId ?? "—"}</span></div>
                            <div><span className="text-muted-foreground">Order ID:</span> <span className="font-mono text-xs">{p.orderId}</span></div>
                            <div><span className="text-muted-foreground">Buyer:</span> {p.buyer?.name ?? "—"} ({p.buyer?.email ?? "—"})</div>
                            <div><span className="text-muted-foreground">Gateway:</span> {p.paymentGateway}</div>
                            <div><span className="text-muted-foreground">Amount:</span> {formatPriceCents(p.amountCents ?? 0)}</div>
                            <div><span className="text-muted-foreground">Status:</span> {p.paymentStatus}</div>
                            <div><span className="text-muted-foreground">Validation date:</span> {fmtDate(p.validationDate)}</div>
                            <div><span className="text-muted-foreground">Created:</span> {fmtDate(p.createdAt)}</div>
                          </div>
                          <div className="mt-3 rounded-md border border-line bg-surface p-3 text-xs text-muted-foreground">
                            <p className="font-medium text-ink">Safe gateway validation metadata</p>
                            <p>Provider: {p.gatewayValidation?.provider ?? "stripe"}</p>
                            <p>Checkout session present: {p.gatewayValidation?.hasCheckoutSession ? "Yes" : "No"}{p.gatewayValidation?.checkoutSessionIdSuffix ? ` (…${p.gatewayValidation.checkoutSessionIdSuffix})` : ""}</p>
                            <p>Payment intent present: {p.gatewayValidation?.hasPaymentIntent ? "Yes" : "No"}{p.gatewayValidation?.paymentIntentIdSuffix ? ` (…${p.gatewayValidation.paymentIntentIdSuffix})` : ""}</p>
                            <p>Webhook/recorded status: {p.gatewayValidation?.webhookStatusRecorded ?? p.paymentStatus}</p>
                          </div>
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
