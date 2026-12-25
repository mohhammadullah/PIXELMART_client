"use client";

import Link from "next/link";
import { ShoppingCart } from "lucide-react";

import { useSession } from "@/components/auth/session-provider";
import { Button } from "@/components/ui/button";

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "U";
  const second = parts[1]?.[0] ?? parts[0]?.[1] ?? "";
  return (first + second).toUpperCase();
}

export function AuthNav() {
  const { user, loading } = useSession();

  if (loading) {
    return <div className="size-10 animate-pulse rounded-full bg-muted-surface" aria-label="Loading session" />;
  }

  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Link
          href="/sign-up"
          className="hidden min-h-10 items-center rounded-full px-2 text-sm font-medium text-[#064E3B] transition-colors hover:text-[#059669] sm:inline-flex"
        >
          Register
        </Link>
        <Button asChild variant="outline" size="sm" className="border-[#059669] text-[#059669] hover:bg-[#D1FAE5] hover:text-[#064E3B]">
          <Link href="/sign-in">Sign in</Link>
        </Button>
      </div>
    );
  }

  const label = `Open ${user.name} profile`;

  return (
    <div className="flex items-center gap-2">
      {user.role === "buyer" ? (
        <Link
          href="/cart"
          aria-label="Cart"
          title="Cart"
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-[#D1FAE5] bg-white text-[#064E3B] transition-colors hover:bg-[#D1FAE5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
        >
          <ShoppingCart className="size-4" aria-hidden="true" />
        </Link>
      ) : null}
      <Link
        href="/account"
        className="hidden sm:inline-flex min-h-10 items-center rounded-full border border-[#D1FAE5] bg-white px-3 text-sm font-medium text-[#064E3B] transition-colors hover:bg-[#D1FAE5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
      >
        Dashboard
      </Link>
      <Link
        href="/account"
        aria-label={label}
        title={user.name}
        className="inline-flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#D1FAE5] bg-[#D1FAE5] text-sm font-semibold text-[#064E3B] transition-colors hover:bg-[#A7F3D0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
      >
        {user.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={user.image}
            alt=""
            className="h-full w-full object-cover"
            referrerPolicy="no-referrer"
          />
        ) : (
          <span aria-hidden="true">{initials(user.name)}</span>
        )}
      </Link>
    </div>
  );
}
