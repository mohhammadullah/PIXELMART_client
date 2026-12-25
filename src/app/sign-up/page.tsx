"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useSession } from "@/components/auth/session-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";

export default function SignUpPage() {
  const router = useRouter();
  const { user, loading, refresh } = useSession();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [image, setImage] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    if (password.length < 8 || !/[A-Z]/.test(password) || !/[a-z]/.test(password)) {
      setError("Use at least 8 characters with one uppercase and one lowercase letter.");
      setBusy(false);
      return;
    }

    const trimmedImage = image.trim();
    if (trimmedImage && !/^https?:\/\/\S+$/i.test(trimmedImage)) {
      setError("Profile photo must be a valid direct image link (http or https).");
      setBusy(false);
      return;
    }

    const result = await authClient.signUp.email({
      name,
      email,
      password,
      ...(trimmedImage ? { image: trimmedImage } : {}),
    });
    if (result.error) {
      setError(result.error.message ?? "We could not create the account. Try a different email.");
      setBusy(false);
      return;
    }

    await refresh();
    try {
      window.sessionStorage.setItem(
        "pixelmart_toast",
        "Account created. Welcome to PixelMart — you are signed in as a Buyer.",
      );
    } catch {
      // Toast is optional when session storage is unavailable.
    }
    router.push("/account");
  }

  return (
    <div className="page-shell py-16">
      <div className="mx-auto max-w-md">
        {!loading && user ? (
          <p
            role="status"
            className="mb-6 rounded-md border border-primary/30 bg-primary/5 px-3 py-2 text-sm text-muted-foreground"
          >
            You are already signed in as {user.name}. Creating another account will switch accounts.
          </p>
        ) : null}
        <h1 className="text-title">Create an account</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Every new account starts as a buyer. Seller access is added later after approval.
        </p>

        <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <label htmlFor="name" className="text-sm font-medium">Your name</label>
            <Input
              id="name"
              name="name"
              autoComplete="name"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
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
            <label htmlFor="image" className="text-sm font-medium">Profile photo URL (optional)</label>
            <Input
              id="image"
              name="image"
              type="url"
              autoComplete="photo"
              placeholder="https://example.com/avatar.png"
              value={image}
              onChange={(event) => setImage(event.target.value)}
            />
            <p className="text-xs text-muted-foreground">Direct image link. Leave blank to use initials.</p>
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="password" className="text-sm font-medium">Password</label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              At least 8 characters, including one uppercase and one lowercase letter.
            </p>
          </div>

          {error ? (
            <p role="alert" className="rounded-md border border-destructive/40 px-3 py-2 text-sm text-danger-brand">
              {error}
            </p>
          ) : null}

          <Button type="submit" size="lg" disabled={busy}>
            {busy ? "Creating account…" : "Create account"}
          </Button>
        </form>

        <p className="mt-6 text-sm text-muted-foreground">
          Already registered?{" "}
          <Link href="/sign-in" className="text-primary underline underline-offset-4">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
