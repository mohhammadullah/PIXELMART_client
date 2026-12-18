"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useSession } from "@/components/auth/session-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiFetch } from "@/lib/session";

type ApplicationStatus = "pending" | "approved" | "rejected";

type SellerApplication = {
  id: string;
  userId: string;
  businessName: string;
  businessDescription: string;
  status: ApplicationStatus;
  reason?: string | null;
  decidedAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

type FormMode = "create" | "edit" | null;

function formatDate(value: string | null | undefined): string {
  if (!value) return "";
  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

const STATUS_BADGE: Record<ApplicationStatus, { label: string; className: string }> = {
  pending: { label: "Pending review", className: "bg-amber/20 text-ink" },
  approved: { label: "Approved", className: "bg-mint/15 text-ink" },
  rejected: { label: "Not approved", className: "bg-destructive/10 text-destructive" },
};

export default function SellerApplyPage() {
  const { user, loading, refresh } = useSession();
  const router = useRouter();

  const [application, setApplication] = useState<SellerApplication | null>(null);
  const [appLoading, setAppLoading] = useState(true);
  const [formMode, setFormMode] = useState<FormMode>(null);
  const [businessName, setBusinessName] = useState("");
  const [businessDescription, setBusinessDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const roleSynced = useRef(false);

  const loadApplication = useCallback(async () => {
    try {
      const response = await apiFetch("/api/seller-applications/me");
      if (response.ok) {
        const data = (await response.json()) as { application: SellerApplication | null };
        setApplication(data.application);
        setFormMode(data.application ? null : "create");
      } else {
        // Load failed — fall back to the form; the server rejects duplicates on submit.
        setFormMode("create");
      }
    } catch {
      setFormMode("create");
    }
    setAppLoading(false);
  }, []);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/sign-in");
      return;
    }
    if (user?.status === "blocked") {
      router.replace("/blocked");
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (loading || !user) return;
    // Non-buyer roles never read appLoading; only buyers fetch an application.
    if (user.role !== "buyer") return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadApplication();
  }, [loading, user, loadApplication]);

  // If an admin approved while this tab was open, re-sync the session role so
  // the nav and this page switch to the seller view.
  useEffect(() => {
    if (application?.status === "approved" && user?.role === "buyer" && !roleSynced.current) {
      roleSynced.current = true;
      void refresh();
    }
  }, [application, user, refresh]);

  async function submitApplication(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);

    const response = await apiFetch("/api/seller-applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ businessName, businessDescription }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data?.error ?? "Could not submit your application. Try again.");
      setBusy(false);
      return;
    }

    setMessage("Application submitted.");
    setFormMode(null);
    await loadApplication();
    setBusy(false);
  }

  async function saveApplication(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);

    const response = await apiFetch("/api/seller-applications/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ businessName, businessDescription }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data?.error ?? "Could not save your changes. Try again.");
      setBusy(false);
      return;
    }

    setMessage("Changes saved.");
    setFormMode(null);
    await loadApplication();
    setBusy(false);
  }

  function startEdit() {
    if (!application) return;
    setBusinessName(application.businessName);
    setBusinessDescription(application.businessDescription);
    setError(null);
    setMessage(null);
    setFormMode("edit");
  }

  function startReapply() {
    setBusinessName(application?.businessName ?? "");
    setBusinessDescription(application?.businessDescription ?? "");
    setError(null);
    setMessage(null);
    setFormMode("create");
  }

  if (loading || (user?.role === "buyer" && appLoading)) {
    return (
      <div className="page-shell py-16">
        <div className="h-5 w-44 animate-pulse rounded bg-muted-surface" />
        <div className="mt-6 h-64 max-w-xl animate-pulse rounded-xl bg-muted-surface" />
      </div>
    );
  }

  if (!user) return null;

  const form = (
    <Card className="max-w-xl">
      <CardHeader>
        <CardTitle>
          {formMode === "edit" ? "Edit your application" : "Application details"}
        </CardTitle>
        <CardDescription>
          Tell the review team what you plan to sell. You can edit this while it is pending.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={formMode === "edit" ? saveApplication : submitApplication} className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <label htmlFor="businessName" className="text-sm font-medium">
              Business name
            </label>
            <Input
              id="businessName"
              name="businessName"
              required
              minLength={2}
              maxLength={100}
              value={businessName}
              onChange={(event) => setBusinessName(event.target.value)}
              disabled={busy}
              placeholder="Acme Crafts"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="businessDescription" className="text-sm font-medium">
              What will you sell?
            </label>
            <textarea
              id="businessDescription"
              name="businessDescription"
              required
              minLength={10}
              maxLength={1000}
              rows={5}
              value={businessDescription}
              onChange={(event) => setBusinessDescription(event.target.value)}
              disabled={busy}
              placeholder="Templates, UI kits, presets — describe your digital products in a sentence or two."
              className="flex w-full rounded-md border border-input bg-surface px-3 py-2 text-ink placeholder:text-muted disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
            />
            <p className="text-xs text-muted-foreground">
              10–1000 characters. Reviewed by an administrator before you can sell.
            </p>
          </div>

          {error ? (
            <p
              role="alert"
              className="rounded-md border border-destructive/40 px-3 py-2 text-sm text-danger-brand"
            >
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-3">
            <Button type="submit" size="lg" disabled={busy}>
              {busy
                ? formMode === "edit"
                  ? "Saving…"
                  : "Submitting…"
                : formMode === "edit"
                  ? "Save changes"
                  : "Submit application"}
            </Button>
            {formMode === "edit" ? (
              <Button
                type="button"
                variant="outline"
                size="lg"
                disabled={busy}
                onClick={() => {
                  setFormMode(null);
                  setError(null);
                  setMessage(null);
                }}
              >
                Cancel
              </Button>
            ) : null}
          </div>
        </form>
      </CardContent>
    </Card>
  );

  if (user.role === "seller") {
    return (
      <div className="page-shell py-16">
        <p className="eyebrow">Seller account</p>
        <h1 className="mt-4 text-title">You&apos;re already a seller</h1>
        <p className="mt-3 max-w-prose text-sm text-muted-foreground">
          Your seller application was approved. Manage your storefront from the seller
          workspace.
        </p>
        <div className="mt-8">
          <Button asChild size="lg">
            <Link href="/seller">Open seller workspace</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (user.role === "admin") {
    return (
      <div className="page-shell py-16">
        <p className="eyebrow">Admin account</p>
        <h1 className="mt-4 text-title">Admin accounts don&apos;t apply</h1>
        <p className="mt-3 max-w-prose text-sm text-muted-foreground">
          This form is for buyers who want to start selling. Review seller applications
          from the admin queue instead.
        </p>
        <div className="mt-8">
          <Button asChild size="lg">
            <Link href="/admin/applications">Open application queue</Link>
          </Button>
        </div>
      </div>
    );
  }

  // Buyer: no application yet → the form.
  if (!application && formMode === "create") {
    return (
      <div className="page-shell py-16">
        <p className="eyebrow">Sell on PixelMart</p>
        <h1 className="mt-4 text-title">Become a seller</h1>
        <p className="mt-3 max-w-prose text-sm text-muted-foreground">
          Apply once, get reviewed by an administrator, then open your seller workspace.
          Your application stays editable until a decision is made.
        </p>
        <div className="mt-8">{form}</div>
      </div>
    );
  }

  if (!application) {
    return (
      <div className="page-shell py-16">
        <div className="h-5 w-44 animate-pulse rounded bg-muted-surface" />
        <div className="mt-6 h-48 max-w-xl animate-pulse rounded-xl bg-muted-surface" />
      </div>
    );
  }

  const badge = STATUS_BADGE[application.status];

  return (
    <div className="page-shell py-16">
      <p className="eyebrow">Sell on PixelMart</p>
      <h1 className="mt-4 text-title">
        {application.status === "pending"
          ? "Your application is under review"
          : application.status === "approved"
            ? "Application approved"
            : "Application not approved"}
      </h1>
      <p className="mt-3 max-w-prose text-sm text-muted-foreground">
        {application.status === "pending"
          ? "An administrator is reviewing your application. You can edit it while it is pending."
          : application.status === "approved"
            ? "Your seller account is active. Head to the workspace to start setting up your storefront."
            : "This application was not approved. You can update your answers and apply again."}
      </p>

      {message ? (
        <p role="status" className="mt-6 max-w-xl rounded-md border border-mint/40 px-3 py-2 text-sm text-muted-foreground">
          {message}
        </p>
      ) : null}

      <div className="mt-8 max-w-xl">
        {formMode ? (
          form
        ) : (
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <CardTitle>{application.businessName}</CardTitle>
                <Badge className={badge.className}>{badge.label}</Badge>
              </div>
              <CardDescription>
                Submitted {formatDate(application.createdAt)}
                {application.status !== "pending" && application.decidedAt
                  ? ` · Decided ${formatDate(application.decidedAt)}`
                  : ""}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                {application.businessDescription}
              </p>
              {application.status === "rejected" && application.reason ? (
                <p className="mt-4 rounded-md border border-destructive/40 px-3 py-2 text-sm text-danger-brand">
                  Reviewer note: {application.reason}
                </p>
              ) : null}
            </CardContent>
            <CardFooter className="flex flex-wrap gap-3">
              {application.status === "pending" ? (
                <>
                  <Button type="button" onClick={startEdit}>
                    Edit application
                  </Button>
                  <span className="text-xs text-muted-foreground">
                    Editing replaces your saved answers.
                  </span>
                </>
              ) : null}
              {application.status === "rejected" ? (
                <Button type="button" onClick={startReapply}>
                  Apply again
                </Button>
              ) : null}
              {application.status === "approved" ? (
                <>
                  <Button asChild>
                    <Link href="/seller">Open seller workspace</Link>
                  </Button>
                  <span className="text-xs text-muted-foreground">
                    If your account still shows as buyer, sign out and back in to refresh
                    your role.
                  </span>
                </>
              ) : null}
            </CardFooter>
          </Card>
        )}
      </div>

      <div className="mt-8">
        <Button asChild variant="outline">
          <Link href="/account">Back to account</Link>
        </Button>
      </div>
    </div>
  );
}
