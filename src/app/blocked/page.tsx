"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { useSession } from "@/components/auth/session-provider";
import { Button } from "@/components/ui/button";

export default function BlockedPage() {
  const router = useRouter();
  const { signOut } = useSession();

  async function handleSignOut() {
    await signOut();
    router.replace("/sign-in");
  }

  return (
    <div className="page-shell py-24">
      <div className="mx-auto max-w-md">
        <p className="eyebrow">Account blocked</p>
        <h1 className="mt-4 text-title">Your account is blocked</h1>
        <p className="mt-3 max-w-prose text-sm text-muted-foreground">
          This account has been blocked by an administrator. Please contact support if you believe
          this is in error.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button size="lg" onClick={handleSignOut}>
            Sign out
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/">Back to home</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
