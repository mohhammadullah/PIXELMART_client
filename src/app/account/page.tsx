"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Compass, Heart, Package, Settings, Sparkles, Star, TrendingUp } from "lucide-react";

import { useSession } from "@/components/auth/session-provider";
import { DashboardShell, type DashboardRole } from "@/components/layout/dashboard-shell";
import { ForYouRecommendations } from "@/components/products/for-you-recommendations";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiFetch } from "@/lib/session";

interface DashboardStats {
  wishlistCount: number;
  purchaseCount: number;
  reviewCount: number;
}

type RecentOrder = {
  id: string;
  status: string;
  totalCents: number;
  createdAt: string;
  items: Array<{ productTitle: string }>;
};

const WORKSPACE_EYEBROW: Record<DashboardRole, string> = {
  buyer: "Buyer workspace",
  seller: "Seller workspace",
  admin: "Admin console",
};

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

function formatMoney(cents: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
}

function statusLabel(status: string): string {
  return status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function statusClass(status: string): string {
  if (status === "paid" || status === "delivered") return "bg-mint/15 text-ink";
  if (status === "pending" || status === "shipped" || status === "out_for_delivery") return "bg-amber/15 text-ink";
  if (status === "failed" || status === "cancelled" || status === "expired") return "bg-destructive/10 text-destructive";
  return "bg-muted-surface text-muted-foreground";
}

export default function AccountPage() {
  const { user, loading, refresh, signOut } = useSession();
  const router = useRouter();

  const [name, setName] = useState(user?.name ?? "");
  const [syncedNameFor, setSyncedNameFor] = useState<string | null>(user?.id ?? null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);

  if (user && syncedNameFor !== user.id) {
    setSyncedNameFor(user.id);
    setName(user.name ?? "");
  }

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/sign-in");
      return;
    }
    if (user?.status === "blocked") {
      router.replace("/blocked");
      return;
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (!user || user.role !== "buyer") return;
    let cancelled = false;
    (async () => {
      setStatsLoading(true);
      try {
        const res = await apiFetch("/api/buyer/dashboard-stats");
        if (!res.ok) throw new Error("Failed to load stats");
        const data = (await res.json()) as DashboardStats;
        if (!cancelled) { setStats(data); setStatsLoading(false); }
      } catch (err) {
        if (!cancelled) {
          setStatsError(err instanceof Error ? err.message : "Failed to load stats");
          setStatsLoading(false);
        }
      }
    })();
    return () => { cancelled = true; };
  }, [user]);

  useEffect(() => {
    if (!user || user.role !== "buyer") return;
    let cancelled = false;
    (async () => {
      setOrdersLoading(true);
      try {
        const res = await apiFetch("/api/buyer/orders");
        if (!res.ok) throw new Error("Failed to load orders");
        const data = (await res.json()) as { orders?: RecentOrder[] };
        if (!cancelled) {
          setRecentOrders((data.orders ?? []).slice(0, 3));
          setOrdersLoading(false);
        }
      } catch {
        if (!cancelled) { setRecentOrders([]); setOrdersLoading(false); }
      }
    })();
    return () => { cancelled = true; };
  }, [user]);

  if (loading) {
    return (
      <div className="dashboard-shell py-16">
        <div className="h-5 w-40 animate-pulse rounded bg-muted-surface" />
        <div className="mt-6 h-24 max-w-md animate-pulse rounded-lg bg-muted-surface" />
      </div>
    );
  }

  if (!user) return null;

  if (user.status === "blocked") {
    return (
      <div className="page-shell py-16">
        <div className="max-w-md">
          <p className="eyebrow">Account blocked</p>
          <h1 className="mt-4 text-title">Your account is blocked</h1>
          <p className="mt-3 max-w-prose text-sm text-muted-foreground">
            This account has been blocked by an administrator. Please contact support if you believe this is in error.
          </p>
          <div className="mt-8">
            <Button asChild variant="outline">
              <Link href="/sign-in">Sign in with another account</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const isBuyer = user.role === "buyer";
  const role: DashboardRole = user.role;

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    const response = await apiFetch("/api/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data?.error ?? "Could not update your name. Try again.");
      setBusy(false);
      return;
    }
    setMessage("Name updated.");
    await refresh();
    setBusy(false);
  }

  return (
    <DashboardShell
      role={role}
      eyebrow={WORKSPACE_EYEBROW[role]}
      title={isBuyer ? `Welcome back, ${user.name.split(" ")[0] || "there"}` : "Account details"}
      description={
        isBuyer
          ? "Manage your orders, saved products, and recommendations from one place."
          : "Your profile, role, and account information."
      }
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {isBuyer ? (
            <Button asChild size="sm" className="gap-2">
              <Link href="/explore">
                <Compass className="h-4 w-4" aria-hidden="true" />
                Explore products
              </Link>
            </Button>
          ) : null}
          <Button type="button" variant="outline" size="sm" onClick={() => void signOut()}>
            Sign out
          </Button>
        </div>
      }
    >
      {isBuyer && statsError && (
        <p className="rounded-md border border-destructive/40 px-3 py-2 text-sm text-danger-brand" role="alert">
          Could not load dashboard stats: {statsError}
        </p>
      )}

      {isBuyer && (
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-3 pb-2">
              <div>
                <CardDescription>Saved items</CardDescription>
                <CardTitle className="mt-1 text-base">Wishlist</CardTitle>
              </div>
              <div className="flex size-9 items-center justify-center rounded-lg bg-violet-soft text-primary">
                <Heart className="size-4" aria-hidden="true" />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold tabular-nums text-ink">{statsLoading ? "—" : (stats?.wishlistCount ?? 0)}</p>
              <Link href="/account/wishlist" className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                View wishlist <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-3 pb-2">
              <div>
                <CardDescription>Total orders</CardDescription>
                <CardTitle className="mt-1 text-base">Purchases</CardTitle>
              </div>
              <div className="flex size-9 items-center justify-center rounded-lg bg-mint/15 text-mint">
                <Package className="size-4" aria-hidden="true" />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold tabular-nums text-ink">{statsLoading ? "—" : (stats?.purchaseCount ?? 0)}</p>
              <Link href="/buyer/orders" className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                View orders <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-3 pb-2">
              <div>
                <CardDescription>Your feedback</CardDescription>
                <CardTitle className="mt-1 text-base">Reviews</CardTitle>
              </div>
              <div className="flex size-9 items-center justify-center rounded-lg bg-amber/15 text-amber">
                <Star className="size-4" aria-hidden="true" />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold tabular-nums text-ink">{statsLoading ? "—" : (stats?.reviewCount ?? 0)}</p>
              <Link href="/account/insights" className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                View insights <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </CardContent>
          </Card>
        </div>
      )}

      {isBuyer && (
        <Card>
          <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle>Recent orders</CardTitle>
              <CardDescription>Your latest purchases and their status.</CardDescription>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/buyer/orders">All orders</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {ordersLoading ? (
              <div className="space-y-3" aria-busy="true" aria-label="Loading recent orders">
                <div className="h-14 animate-pulse rounded-lg bg-muted-surface" />
                <div className="h-14 animate-pulse rounded-lg bg-muted-surface" />
              </div>
            ) : recentOrders.length === 0 ? (
              <div className="rounded-xl border border-dashed border-line bg-canvas px-6 py-10 text-center">
                <Package className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
                <p className="mt-3 text-sm font-medium text-ink">No orders yet</p>
                <p className="mt-1 text-sm text-muted-foreground">When you buy a product, your order will appear here.</p>
                <Button asChild variant="outline" size="sm" className="mt-4">
                  <Link href="/explore">Explore products</Link>
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-line rounded-xl border border-line">
                {recentOrders.map((order) => (
                  <Link key={order.id} href={`/buyer/orders/${order.id}`} className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 transition-colors hover:bg-muted-surface/50">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">
                        {order.items?.[0]?.productTitle ?? "Order"}{(order.items?.length ?? 0) > 1 ? ` +${(order.items?.length ?? 0) - 1} more` : ""}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">{formatDate(order.createdAt)}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium text-ink">{formatMoney(order.totalCents)}</span>
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${statusClass(order.status)}`}>
                        {statusLabel(order.status)}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {isBuyer && (
        <div className="border-b border-line pb-2">
          <ForYouRecommendations variant="dashboard" limit={6} />
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <CardHeader>
            <CardTitle>Profile information</CardTitle>
            <CardDescription>Manage the name shown on your account.</CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-5">
              <div className="grid gap-1 sm:grid-cols-[160px_1fr] sm:items-center">
                <dt className="text-sm font-medium text-muted-foreground">Name</dt>
                <dd className="text-sm text-ink">{user.name}</dd>
              </div>
              <div className="grid gap-1 sm:grid-cols-[160px_1fr] sm:items-center">
                <dt className="text-sm font-medium text-muted-foreground">Email</dt>
                <dd className="text-sm text-ink break-all">{user.email}</dd>
              </div>
              <div className="grid gap-1 sm:grid-cols-[160px_1fr] sm:items-center">
                <dt className="text-sm font-medium text-muted-foreground">Role</dt>
                <dd className="text-sm text-ink capitalize">{user.role}</dd>
              </div>
              <div className="grid gap-1 sm:grid-cols-[160px_1fr] sm:items-center">
                <dt className="text-sm font-medium text-muted-foreground">Status</dt>
                <dd>
                  <span className="inline-flex items-center rounded-full bg-mint/15 px-2.5 py-1 text-xs font-medium text-ink capitalize">
                    {user.status}
                  </span>
                </dd>
              </div>
            </dl>

            <form onSubmit={onSubmit} className="mt-8 border-t border-line pt-6">
              <h3 className="text-sm font-semibold text-ink mb-4">Update display name</h3>
              <div className="flex flex-col gap-3 max-w-sm">
                <label htmlFor="name" className="sr-only">Display name</label>
                <Input
                  id="name"
                  name="name"
                  autoComplete="name"
                  placeholder="Enter your name"
                  required
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  disabled={busy}
                />
                <Button type="submit" disabled={busy}>
                  {busy ? "Updating..." : "Update name"}
                </Button>
              </div>

              {error ? (
                <p role="alert" className="mt-4 rounded-md border border-destructive/40 px-3 py-2 text-sm text-danger-brand">
                  {error}
                </p>
              ) : null}
              {message ? (
                <p role="status" className="mt-4 rounded-md border border-mint/40 px-3 py-2 text-sm text-muted-foreground">
                  {message}
                </p>
              ) : null}
            </form>
          </CardContent>
        </Card>

        {isBuyer && (
          <Card>
            <CardHeader>
              <CardTitle>Quick actions</CardTitle>
              <CardDescription>Common places to continue.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3">
              <Link href="/buyer/orders" className="flex items-center gap-3 rounded-xl border border-line px-4 py-3 text-sm font-medium text-ink transition-colors hover:bg-muted-surface">
                <Package className="size-4 text-muted-foreground" aria-hidden="true" /> My orders
              </Link>
              <Link href="/account/wishlist" className="flex items-center gap-3 rounded-xl border border-line px-4 py-3 text-sm font-medium text-ink transition-colors hover:bg-muted-surface">
                <Heart className="size-4 text-muted-foreground" aria-hidden="true" /> Wishlist
              </Link>
              <Link href="/explore" className="flex items-center gap-3 rounded-xl border border-line px-4 py-3 text-sm font-medium text-ink transition-colors hover:bg-muted-surface">
                <Compass className="size-4 text-muted-foreground" aria-hidden="true" /> Discover products
              </Link>
              <Link href="/assistant" className="flex items-center gap-3 rounded-xl border border-line px-4 py-3 text-sm font-medium text-ink transition-colors hover:bg-muted-surface">
                <Sparkles className="size-4 text-muted-foreground" aria-hidden="true" /> AI Assistant
              </Link>
              <Link href="/account/insights" className="flex items-center gap-3 rounded-xl border border-line px-4 py-3 text-sm font-medium text-ink transition-colors hover:bg-muted-surface">
                <TrendingUp className="size-4 text-muted-foreground" aria-hidden="true" /> Insights
              </Link>
              <Link href="/seller/apply" className="flex items-center gap-3 rounded-xl border border-line px-4 py-3 text-sm font-medium text-ink transition-colors hover:bg-muted-surface">
                <Settings className="size-4 text-muted-foreground" aria-hidden="true" /> Become a seller
              </Link>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardShell>
  );
}
