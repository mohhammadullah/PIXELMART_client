"use client";

import Link from "next/link";

import { useSession } from "@/components/auth/session-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const ROLE_BADGE_VARIANT: Record<"admin" | "seller" | "buyer", "default" | "warning" | "success"> = {
  admin: "default",
  seller: "warning",
  buyer: "success",
};

export function AuthNav() {
  const { user, loading, signOut } = useSession();

  if (loading) {
    return <span className="text-sm text-muted-foreground">Checking session…</span>;
  }

  if (!user) {
    return (
      <Button asChild variant="outline" size="sm">
        <Link href="/sign-in">Sign in</Link>
      </Button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Badge variant={ROLE_BADGE_VARIANT[user.role]}>
        {user.role}
      </Badge>
      <Link href="/account" className="inline-flex min-h-11 items-center text-sm font-medium text-ink">
        {user.name}
      </Link>
      {user.role === "buyer" && (
        <>
          <Link
            href="/account/insights"
            className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-ink"
          >
            Insights
          </Link>
          <Link href="/seller/apply" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-ink">
            Become a seller
          </Link>
        </>
      )}
      {user.role === "seller" && (
        <>
          <Link href="/seller" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-ink">
            Seller workspace
          </Link>
          <Link
            href="/seller/analytics"
            className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-ink"
          >
            Analytics
          </Link>
        </>
      )}
      {user.role === "admin" && (
        <>
          <Link href="/admin/applications" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-ink">
            Applications
          </Link>
          <Link href="/admin/products" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-ink">
            Products
          </Link>
          <Link href="/admin/users" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-ink">
            User management
          </Link>
          <Link
            href="/admin/analytics"
            className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-ink"
          >
            Analytics
          </Link>
        </>
      )}
      <Button type="button" variant="ghost" size="sm" onClick={() => void signOut()}>
        Sign out
      </Button>
    </div>
  );
}
