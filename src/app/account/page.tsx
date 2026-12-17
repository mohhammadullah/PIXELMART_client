"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useSession } from "@/components/auth/session-provider";
import { Button } from "@/components/ui/button";

export default function AccountPage() {
  const { user, loading } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace("/sign-in");
  }, [loading, user, router]);

  if (loading) {
    return (
      <div className="page-shell py-16">
        <div className="h-5 w-40 animate-pulse rounded bg-muted-surface" />
        <div className="mt-6 h-24 max-w-md animate-pulse rounded-lg bg-muted-surface" />
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="page-shell py-16">
      <p className="eyebrow">Your account</p>
      <h1 className="mt-4 text-title">Account details</h1>
      <p className="mt-3 max-w-prose text-sm text-muted-foreground">
        This page is protected. The values below come from your signed-in session, not from a sample.
      </p>

      <dl className="mt-10 max-w-md border-t border-line">
        <div className="flex justify-between gap-6 border-b border-line py-4">
          <dt className="text-sm text-muted-foreground">Name</dt>
          <dd className="text-sm font-medium">{user.name}</dd>
        </div>
        <div className="flex justify-between gap-6 border-b border-line py-4">
          <dt className="text-sm text-muted-foreground">Email</dt>
          <dd className="text-sm font-medium">{user.email}</dd>
        </div>
        <div className="flex justify-between gap-6 border-b border-line py-4">
          <dt className="text-sm text-muted-foreground">Role</dt>
          <dd className="text-sm font-medium">{user.role}</dd>
        </div>
      </dl>

      <div className="mt-8">
        <Button asChild variant="outline">
          <Link href="/design-system">Back to design system</Link>
        </Button>
      </div>
    </div>
  );
}
