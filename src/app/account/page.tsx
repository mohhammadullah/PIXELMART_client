"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useSession } from "@/components/auth/session-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiFetch } from "@/lib/session";

export default function AccountPage() {
  const { user, loading, refresh } = useSession();
  const router = useRouter();

  const [name, setName] = useState(user?.name ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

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
          <dd className="text-sm font-medium wrap-anywhere">{user.email}</dd>
        </div>
        <div className="flex justify-between gap-6 border-b border-line py-4">
          <dt className="text-sm text-muted-foreground">Role</dt>
          <dd className="text-sm font-medium">{user.role}</dd>
        </div>
        <div className="flex justify-between gap-6 border-b border-line py-4">
          <dt className="text-sm text-muted-foreground">Status</dt>
          <dd className="text-sm font-medium">{user.status}</dd>
        </div>
      </dl>

      <form
        onSubmit={onSubmit}
        className="mt-10 max-w-md border-t border-line pt-8 flex flex-col gap-4"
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

      <div className="mt-8">
        <Button asChild variant="outline">
          <Link href="/design-system">Back to design system</Link>
        </Button>
      </div>
    </div>
  );
}
