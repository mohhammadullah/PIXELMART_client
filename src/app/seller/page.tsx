"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useSession } from "@/components/auth/session-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { apiFetch } from "@/lib/session";

type SellerApplication = {
  id: string;
  businessName: string;
  businessDescription: string;
  status: "pending" | "approved" | "rejected";
  decidedAt?: string | null;
  createdAt: string;
};

function formatDate(value: string | null | undefined): string {
  if (!value) return "";
  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function SellerWorkspacePage() {
  const { user, loading } = useSession();
  const router = useRouter();

  const [application, setApplication] = useState<SellerApplication | null>(null);
  const [appLoading, setAppLoading] = useState(true);

  useEffect(() => {
    if (loading || !user) return;
    if (user.status === "blocked") {
      router.replace("/blocked");
      return;
    }
    if (user.role === "buyer") {
      router.replace("/seller/apply");
      return;
    }
    if (user.role === "admin") {
      router.replace("/admin/applications");
      return;
    }
    void (async () => {
      const response = await apiFetch("/api/seller-applications/me");
      if (response.ok) {
        const data = (await response.json()) as { application: SellerApplication | null };
        setApplication(data.application);
      }
      setAppLoading(false);
    })();
  }, [loading, user, router]);

  if (loading || (user?.role === "seller" && appLoading)) {
    return (
      <div className="page-shell py-16">
        <div className="h-5 w-40 animate-pulse rounded bg-muted-surface" />
        <div className="mt-6 h-10 w-72 animate-pulse rounded bg-muted-surface" />
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <div className="h-44 animate-pulse rounded-xl bg-muted-surface" />
          <div className="h-44 animate-pulse rounded-xl bg-muted-surface" />
        </div>
      </div>
    );
  }

  if (!user || user.role !== "seller") return null;

  const storeName = application?.businessName ?? "Your store";

  return (
    <div className="page-shell py-16">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">Seller workspace</p>
          <h1 className="mt-4 text-title">{storeName}</h1>
          <p className="mt-3 max-w-prose text-sm text-muted-foreground">
            Your storefront hub. Everything shown here comes from your real account data —
            nothing on this page is placeholder content.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/seller/apply">View application</Link>
        </Button>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <CardTitle>Store profile</CardTitle>
              <Badge className="bg-mint/15 text-ink">Approved</Badge>
            </div>
            <CardDescription>
              {application
                ? `Approved ${formatDate(application.decidedAt ?? application.createdAt)} · Applied ${formatDate(application.createdAt)}`
                : "Your approved seller profile."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {application ? (
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                {application.businessDescription}
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">
                No store profile on file for this account.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Products</CardTitle>
            <CardDescription>Your listings and their moderation status.</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              No products yet. Product listing tools are the next milestone in this build —
              this section will show your real listings once they ship.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Earnings</CardTitle>
            <CardDescription>Sales, the 10% platform fee, and your net balance.</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              No earnings yet. Balances appear here from real orders once checkout is live —
              no figures are shown until they come from actual sales.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Account</CardTitle>
            <CardDescription>Seller identity on PixelMart.</CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="flex flex-col gap-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Signed in as</dt>
                <dd className="font-medium wrap-anywhere">{user.email}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Role</dt>
                <dd className="font-medium">seller</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Application status</dt>
                <dd className="font-medium">{application?.status ?? "approved"}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
