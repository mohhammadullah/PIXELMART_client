"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useSession } from "@/components/auth/session-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";

export default function SignInPage() {
  const router = useRouter();
  const { user, loading, refresh } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && user) router.replace("/account");
  }, [loading, user, router]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    const result = await authClient.signIn.email({ email, password });
    if (result.error) {
      setError(result.error.message ?? "Sign in failed. Check your details and try again.");
      setBusy(false);
      return;
    }

    await refresh();
    router.push("/account");
  }

  if (!loading && user) {
    return (
      <div className="page-shell py-16">
        <div className="mx-auto max-w-md">
          <p className="eyebrow">Already signed in</p>
          <h1 className="mt-4 text-title">You are already signed in</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            Redirecting to your dashboard…
          </p>
          <div className="mt-8">
            <Button asChild>
              <Link href="/account">Go to dashboard</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-shell py-16">
      <div className="mx-auto max-w-md">
        <h1 className="text-title">Sign in</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Access your PixelMart account and purchases.
        </p>

        <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <label htmlFor="email" className="text-sm font-medium">Email address</label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="password" className="text-sm font-medium">Password</label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>

          {error ? (
            <p role="alert" className="rounded-md border border-destructive/40 px-3 py-2 text-sm text-danger-brand">
              {error}
            </p>
          ) : null}

          <Button type="submit" size="lg" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </Button>
        </form>

        <p className="mt-6 text-sm text-muted-foreground">
          New here?{" "}
          <Link href="/sign-up" className="text-primary underline underline-offset-4">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
