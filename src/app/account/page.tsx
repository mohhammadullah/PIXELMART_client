"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, LayoutDashboard, Package, Settings, ArrowRight, Compass, TrendingUp } from "lucide-react";

import { useSession } from "@/components/auth/session-provider";
import { DashboardShell, type DashboardRole } from "@/components/layout/dashboard-shell";
import { ForYouRecommendations } from "@/components/products/for-you-recommendations";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiFetch } from "@/lib/session";

interface DashboardStats {
  wishlistCount: number;
  purchaseCount: number;
  reviewCount: number;
}

const WORKSPACE_EYEBROW: Record<DashboardRole, string> = {
  buyer: "Buyer workspace",
  seller: "Seller workspace",
  admin: "Admin console",
};

export default function AccountPage() {
  const { user, loading, refresh } = useSession();
  const router = useRouter();

  const [name, setName] = useState(user?.name ?? "");
  const [syncedNameFor, setSyncedNameFor] = useState<string | null>(user?.id ?? null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);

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
    if (!user || user.role !== "buyer") {
      return;
    }

    let cancelled = false;
    (async () => {
      if (cancelled) return;
      setStatsLoading(true);
      try {
        const res = await apiFetch("/api/buyer/dashboard-stats");
        if (!res.ok) throw new Error("Failed to load stats");
        const data = await res.json();
        if (!cancelled) {
          setStats(data);
          setStatsLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setStatsError(err instanceof Error ? err.message : "Failed to load stats");
          setStatsLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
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
            This account has been blocked by an administrator. Please contact support if you
            believe this is in error.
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
      title={isBuyer ? "Dashboard" : "Account details"}
      description={
        isBuyer
          ? "Your library, orders, and recommendations grounded in real marketplace activity."
          : "Your profile, role, and account information."
      }
      actions={
        isBuyer ? (
          <>
            <Button asChild variant="outline" size="sm" className="gap-2">
              <Link href="/account/wishlist">
                <Heart className="h-4 w-4" aria-hidden="true" />
                Wishlist
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="gap-2">
              <Link href="/buyer/orders">
                <Package className="h-4 w-4" aria-hidden="true" />
                My orders
              </Link>
            </Button>
          </>
        ) : undefined
      }
    >
      {isBuyer && stats !== null && !statsLoading && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium text-muted-foreground">Wishlist items</CardTitle>
              <Heart className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold tabular-nums text-ink">{stats.wishlistCount}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium text-muted-foreground">Purchases</CardTitle>
              <Package className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold tabular-nums text-ink">{stats.purchaseCount}</p>
            </CardContent>
          </Card>
        </div>
      )}

      {isBuyer && statsLoading && (
        <div className="grid gap-4 sm:grid-cols-2" aria-busy="true">
          <Card><CardContent className="h-20 animate-pulse rounded bg-muted-surface" /></Card>
          <Card><CardContent className="h-20 animate-pulse rounded bg-muted-surface" /></Card>
        </div>
      )}

      {isBuyer && statsError && (
        <p className="mb-6 rounded-md border border-destructive/40 px-3 py-2 text-sm text-danger-brand" role="alert">
          Could not load dashboard stats: {statsError}
        </p>
      )}

      {isBuyer && (
        <div className="border-b border-line pb-10">
          <ForYouRecommendations variant="dashboard" limit={6} />
        </div>
      )}

      <div className="space-y-8">
        <Card>
          <CardHeader>
            <CardTitle>Profile information</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-6">
              <div className="grid grid-cols-[1fr_2fr] gap-4 items-center">
                <dt className="text-sm font-medium text-muted-foreground">Name</dt>
                <dd className="text-sm text-ink">{user.name}</dd>
              </div>
              <div className="grid grid-cols-[1fr_2fr] gap-4 items-center">
                <dt className="text-sm font-medium text-muted-foreground">Email</dt>
                <dd className="text-sm text-ink break-all">{user.email}</dd>
              </div>
              <div className="grid grid-cols-[1fr_2fr] gap-4 items-center">
                <dt className="text-sm font-medium text-muted-foreground">Role</dt>
                <dd className="text-sm text-ink capitalize">{user.role}</dd>
              </div>
              <div className="grid grid-cols-[1fr_2fr] gap-4 items-center">
                <dt className="text-sm font-medium text-muted-foreground">Status</dt>
                <dd className="inline-flex w-fit items-center rounded-full px-2 py-0.5 text-xs font-medium bg-success/10 text-success capitalize">
                  {user.status}
                </dd>
              </div>
            </dl>

            <form
              onSubmit={onSubmit}
              className="mt-8 pt-8 border-t border-line"
            >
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
                  {busy ? "Updating…" : "Update name"}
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
              <CardTitle className="flex items-center gap-2">
                <LayoutDashboard className="h-5 w-5 text-mint" aria-hidden="true" />
                Quick actions
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="grid gap-3 sm:grid-cols-2">
                <Button asChild variant="outline" className="h-14 gap-2 justify-start text-left">
                  <Link href="/account/wishlist">
                    <Heart className="h-5 w-5" aria-hidden="true" />
                    <span>View wishlist</span>
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-14 gap-2 justify-start text-left">
                  <Link href="/buyer/orders">
                    <Package className="h-5 w-5" aria-hidden="true" />
                    <span>My orders</span>
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-14 gap-2 justify-start text-left">
                  <Link href="/explore">
                    <Compass className="h-5 w-5" aria-hidden="true" />
                    <span>Discover products</span>
                  </Link>
                </Button>
                <Button asChild variant="outline" className="h-14 gap-2 justify-start text-left">
                  <Link href="/account/insights">
                    <TrendingUp className="h-5 w-5" aria-hidden="true" />
                    <span>View insights</span>
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardShell>
  );
}
