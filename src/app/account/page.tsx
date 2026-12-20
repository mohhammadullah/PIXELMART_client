"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, LayoutDashboard, Package, Settings, ArrowRight, Shield } from "lucide-react";

import { useSession } from "@/components/auth/session-provider";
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

export default function AccountPage() {
  const { user, loading, refresh } = useSession();
  const router = useRouter();

  const [name, setName] = useState(user?.name ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);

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
      <div className="page-shell py-16">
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
  const isSeller = user.role === "seller" || user.role === "admin";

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
    <div className="page-shell py-16">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow">{isBuyer ? "Buyer workspace" : "Your account"}</p>
          <h1 className="mt-4 text-title">{isBuyer ? "Dashboard" : "Account details"}</h1>
        </div>
        {isBuyer && (
          <div className="flex gap-2">
            <Button asChild variant="outline" className="gap-2">
              <Link href="/account/wishlist">
                <Heart className="h-4 w-4" aria-hidden="true" />
                Wishlist
              </Link>
            </Button>
          </div>
        )}
      </div>

      {isBuyer && stats !== null && !statsLoading && (
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Wishlist items</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <p className="font-display text-3xl font-semibold tabular-nums text-ink">{stats.wishlistCount}</p>
                <Button asChild variant="ghost" size="sm" className="h-8 gap-1 text-primary">
                  <Link href="/account/wishlist">View <ArrowRight className="h-3 w-3" /></Link>
                </Button>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Purchases</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <p className="font-display text-3xl font-semibold tabular-nums text-ink">{stats.purchaseCount}</p>
                <Button asChild variant="ghost" size="sm" className="h-8 gap-1 text-primary">
                  <Link href="/account/purchases">View <ArrowRight className="h-3 w-3" /></Link>
                </Button>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Reviews written</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <p className="font-display text-3xl font-semibold tabular-nums text-ink">{stats.reviewCount}</p>
                <Button asChild variant="ghost" size="sm" className="h-8 gap-1 text-primary">
                  <Link href="/account/reviews">View <ArrowRight className="h-3 w-3" /></Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {isBuyer && statsLoading && (
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
          <Card><CardContent className="h-20 animate-pulse rounded bg-muted-surface" /></Card>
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
        <div className="mb-10 border-b border-line pb-10">
          <ForYouRecommendations variant="dashboard" limit={6} />
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-8">
          <Card className="border-t-2 border-primary">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5 text-primary" aria-hidden="true" />
                Profile information
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <dl className="border-t border-line max-w-md">
                <div className="flex justify-between gap-6 border-b border-line py-4">
                  <dt className="text-sm text-muted-foreground">Name</dt>
                  <dd className="text-sm font-medium">{user.name}</dd>
                </div>
                <div className="flex justify-between gap-6 border-b border-line py-4">
                  <dt className="text-sm text-muted-foreground">Email</dt>
                  <dd className="text-sm font-medium wrap-anywhere">{user.email}</dd>
                </div>
                <div className="flex justify-between gap-6 border-b border-line py-4">
                  <dt className="text-sm text-muted-foreground">Role</dt>
                  <dd className="text-sm font-medium capitalize">{user.role}</dd>
                </div>
                <div className="flex justify-between gap-6 border-b border-line py-4">
                  <dt className="text-sm text-muted-foreground">Status</dt>
                  <dd className="text-sm font-medium capitalize">{user.status}</dd>
                </div>
              </dl>

              <form
                onSubmit={onSubmit}
                className="mt-6 max-w-md border-t border-line pt-6 flex flex-col gap-4"
              >
                <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-3">
                  Update name
                </h2>
                <div className="flex flex-col gap-2">
                  <label htmlFor="name" className="text-sm font-medium">
                    Your name
                  </label>
                  <Input
                    id="name"
                    name="name"
                    autoComplete="name"
                    required
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    disabled={busy}
                  />
                </div>

                {error ? (
                  <p role="alert" className="rounded-md border border-destructive/40 px-3 py-2 text-sm text-danger-brand">
                    {error}
                  </p>
                ) : null}
                {message ? (
                  <p role="status" className="rounded-md border border-mint/40 px-3 py-2 text-sm text-muted-foreground">
                    {message}
                  </p>
                ) : null}

                <Button type="submit" size="lg" disabled={busy}>
                  {busy ? "Updating…" : "Update name"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {isBuyer && (
            <Card className="border-t-2 border-mint">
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
                    <Link href="/account/purchases">
                      <Package className="h-5 w-5" aria-hidden="true" />
                      <span>My purchases</span>
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="h-14 gap-2 justify-start text-left">
                    <Link href="/explore">
                      <LayoutDashboard className="h-5 w-5" aria-hidden="true" />
                      <span>Discover products</span>
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="h-14 gap-2 justify-start text-left">
                    <Link href="/categories">
                      <Shield className="h-5 w-5" aria-hidden="true" />
                      <span>Browse categories</span>
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {isSeller && (
            <Card className="border-t-2 border-primary">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package className="h-5 w-5 text-primary" aria-hidden="true" />
                  Seller tools
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Button asChild variant="outline" className="h-14 gap-2 justify-start text-left">
                    <Link href="/seller/products">
                      <Package className="h-5 w-5" aria-hidden="true" />
                      <span>Manage products</span>
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="h-14 gap-2 justify-start text-left">
                    <Link href="/seller/orders">
                      <LayoutDashboard className="h-5 w-5" aria-hidden="true" />
                      <span>View orders</span>
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="h-14 gap-2 justify-start text-left">
                    <Link href="/seller/applications">
                      <Shield className="h-5 w-5" aria-hidden="true" />
                      <span>Applications</span>
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <aside className="hidden lg:block">
          <Card>
            <CardHeader>
              <CardTitle>Account status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Account status</span>
                <span className={`inline-flex items-center gap-1 font-medium ${
                  user.status === "active" ? "text-mint" :
                  user.status === "pending" ? "text-primary" : "text-danger-brand"
                }`}>
                  {user.status}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Role</span>
                <span className="font-medium capitalize">{user.role}</span>
              </div>
              <hr className="border-line" />
              <p className="text-xs text-muted-foreground">
                Need help? Contact support or visit our help center.
              </p>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
