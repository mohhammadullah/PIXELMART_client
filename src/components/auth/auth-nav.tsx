"use client";

import Link from "next/link";

import { useSession } from "@/components/auth/session-provider";
import { Button } from "@/components/ui/button";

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
    <div className="flex items-center gap-3">
      <Link href="/account" className="inline-flex min-h-11 items-center text-sm font-medium text-ink">
        {user.name}
      </Link>
      <Button type="button" variant="ghost" size="sm" onClick={() => void signOut()}>
        Sign out
      </Button>
    </div>
  );
}
