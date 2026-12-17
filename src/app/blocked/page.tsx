"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function BlockedPage() {
  return (
    <div className="page-shell py-24">
      <div className="max-w-md mx-auto">
        <p className="eyebrow">Account blocked</p>
        <h1 className="mt-4 text-title">Your account is blocked</h1>
        <p className="mt-3 max-w-prose text-sm text-muted-foreground">
          This account has been blocked by an administrator. Please contact support if you believe
          this is in error.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row gap-3">
          <Button asChild variant="outline" size="lg">
            <Link href="/sign-in">Sign in with another account</Link>
          </Button>
          <Button asChild variant="ghost" size="lg">
            <Link href="/design-system">Back to design system</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
