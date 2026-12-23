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

type OrderStatus = "pending" | "paid" | "failed" | "cancelled" | "expired" | "shipped" | "out_for_delivery" | "delivered";

type OrderRow = {
  id: string;
  orderId: string;
  buyer?: { id: string; name: string; email: string };
  products?: Array<{ id: string; title: string; slug?: string }>;
  product?: { id: string; title: string; slug?: string };
  amountCents: number;
  totalAmountCents?: number;
  status: OrderStatus | string;
  createdAt?: string | null;
  updatedAt?: string | null;
};

const STATUS_OPTIONS: Array<{ value: "" | OrderStatus; label: string }> = [
  { value: "", label: "All statuses" },
  { value: "pending", label: "Pending" },
  { value: "paid", label: "Paid" },
  { value: "shipped", label: "Shipped" },
  { value: "out_for_delivery", label: "Out for delivery" },
  { value: "delivered", label: "Delivered" },
  { value: "failed", label: "Failed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "expired", label: "Expired" },
];

function fmtDate(v?: string | null): string {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleString();
}

export default function AdminOrdersPage() {
  const { user, loading } = useSession();
  const router = useRouter();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [status, setStatus] = useState<"" | OrderStatus>("");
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
      const res = await apiFetch(`/api/admin/orders?${params.toString()}`);
      const data = (await res.json()) as { orders?: OrderRow[]; total?: number; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not load orders.");
        setOrders([]);
        setTotal(0);
        return;
      }
      setOrders(Array.isArray(data.orders) ? data.orders : []);
      setTotal(typeof data.total === "number" ? data.total : 0);
    } catch {
      setError("Could not load orders.");
      setOrders([]);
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
      title="Orders"
      description="Read-only view of all orders. Payment status is set by verified Stripe webhook records and cannot be changed manually."
    >
      {error ? <p role="alert" className="mb-4 rounded-md border border-destructive/40 px-3 py-2 text-sm text-danger-brand">{error}</p> : null}
      <Card className="max-w-6xl">
        <CardHeader className="flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle>All orders</CardTitle>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setPage(1); setSearch(searchInput); }}>
              <Input aria-label="Search orders by Order ID or Buyer Email" placeholder="Order ID or buyer email" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} className="h-9 w-full sm:w-72" />
              <Button type="submit" variant="outline" size="sm">Search</Button>
            </form>
            <select aria-label="Filter by order status" value={status} onChange={(e) => { setStatus(e.target.value as "" | OrderStatus); setPage(1); }} className="h-9 rounded-md border border-input bg-surface px-2 py-1 text-sm text-ink">
              {STATUS_OPTIONS.map((o) => <option key={o.value || "all"} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        </CardHeader>
        <CardContent>
          <p className="mb-3 text-xs text-muted-foreground">{total} order{total === 1 ? "" : "s"} across {pages} page{pages === 1 ? "" : "s"}.</p>
          {busy ? (
            <div className="p-5"><div className="h-5 w-40 animate-pulse rounded bg-muted-surface" /></div>
          ) : orders.length === 0 ? (
            <div className="p-10 text-center text-sm text-muted-foreground">No orders found.</div>
          ) : (
            <div role="region" aria-label="Orders" tabIndex={0} className="min-w-0 max-w-full overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-xs font-medium text-muted-foreground">
                    <th className="pb-3 pr-4">Order</th>
                    <th className="pb-3 pr-4">Buyer</th>
                    <th className="pb-3 pr-4">Product(s)</th>
                    <th className="pb-3 pr-4">Total</th>
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3 pr-4">Date</th>
                    <th className="pb-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <Fragment key={o.id}>
                      <tr className="border-b border-line hover:bg-muted-surface transition-colors">
                        <td className="py-4 pr-4 font-mono text-xs">{o.id}</td>
                        <td className="py-4 pr-4"><div className="font-medium">{o.buyer?.name ?? "—"}</div><div className="text-xs text-muted-foreground">{o.buyer?.email ?? ""}</div></td>
                        <td className="py-4 pr-4 text-muted-foreground">{(o.products && o.products.length > 0 ? o.products.map((p) => p.title).join(", ") : o.product?.title) ?? "—"}</td>
                        <td className="py-4 pr-4 font-mono tabular-nums">{formatPriceCents(o.amountCents ?? 0)}</td>
                        <td className="py-4 pr-4"><span className="inline-flex rounded-full bg-muted-surface px-2 py-0.5 text-xs font-medium">{o.status}</span></td>
                        <td className="py-4 pr-4 text-muted-foreground">{fmtDate(o.createdAt)}</td>
                        <td className="py-4 text-right"><Button variant={openId === o.id ? "default" : "outline"} size="sm" onClick={() => setOpenId(openId === o.id ? null : o.id)}>{openId === o.id ? "Close" : "View"}</Button></td>
                      </tr>
                      {openId === o.id ? (
                        <tr className="border-b border-line"><td colSpan={7} className="bg-muted-surface/60 px-4 py-4 text-sm">
                          <div className="grid gap-2 sm:grid-cols-2">
                            <div><span className="text-muted-foreground">Order ID:</span> <span className="font-mono text-xs">{o.id}</span></div>
                            <div><span className="text-muted-foreground">Buyer:</span> {o.buyer?.name ?? "—"} ({o.buyer?.email ?? "—"})</div>
                            <div><span className="text-muted-foreground">Product:</span> {(o.products?.[0]?.title ?? o.product?.title) ?? "—"}</div>
                            <div><span className="text-muted-foreground">Total:</span> {formatPriceCents(o.amountCents ?? 0)}</div>
                            <div><span className="text-muted-foreground">Status:</span> {o.status}</div>
                            <div><span className="text-muted-foreground">Created:</span> {fmtDate(o.createdAt)}</div>
                            <div><span className="text-muted-foreground">Updated:</span> {fmtDate(o.updatedAt)}</div>
                          </div>
                          <p className="mt-3 text-xs text-muted-foreground">Payment/order status is read-only in admin view and reflects backend records.</p>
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
