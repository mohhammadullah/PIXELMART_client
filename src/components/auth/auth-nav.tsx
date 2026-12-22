"use client";

import { useEffect, useRef, useState } from "react";

import Link from "next/link";

import { useSession } from "@/components/auth/session-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChevronDown } from "lucide-react";

const ROLE_BADGE_VARIANT: Record<"admin" | "seller" | "buyer", "default" | "warning" | "success"> = {
  admin: "default",
  seller: "warning",
  buyer: "success",
};

export function AuthNav() {
  const { user, loading, signOut } = useSession();
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);

  // Close the account menu on outside click.
  useEffect(() => {
    if (!accountMenuOpen) return;
    const onMouseDown = (event: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(event.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, [accountMenuOpen]);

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
    <div className="flex min-w-0 items-center gap-2 sm:gap-3">
      <Badge variant={ROLE_BADGE_VARIANT[user.role]} className="shrink-0">
        {user.role}
      </Badge>
      <div className="relative flex min-w-0 items-center gap-1 sm:gap-2" ref={accountMenuRef}>
        <Link href="/account" className="inline-flex min-h-11 max-w-[120px] items-center truncate text-sm font-medium text-ink sm:max-w-[180px] lg:max-w-none">
          {user.name}
        </Link>
        <button
          type="button"
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-muted-surface hover:text-ink"
          aria-label="Account menu"
          aria-haspopup="menu"
          aria-expanded={accountMenuOpen}
          onClick={() => setAccountMenuOpen((open) => !open)}
        >
          <ChevronDown aria-hidden="true" className="size-4" />
        </button>
        {accountMenuOpen ? (
          <div
            role="menu"
            className="absolute right-0 top-full z-50 mt-2 w-56 rounded-xl border border-line bg-surface p-2 shadow-lg"
          >
            <Link
              role="menuitem"
              href="/account"
              className="block rounded-md px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-muted-surface"
              onClick={() => setAccountMenuOpen(false)}
            >
              Account
            </Link>
            <button
              type="button"
              role="menuitem"
              className="block w-full rounded-md px-3 py-2 text-left text-sm font-medium text-ink transition-colors hover:bg-muted-surface lg:hidden"
              onClick={() => {
                setAccountMenuOpen(false);
                void signOut();
              }}
            >
              Sign out
            </button>
          </div>
        ) : null}
      </div>
      <div className="hidden items-center gap-3 lg:flex">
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
    </div>
  );
}
