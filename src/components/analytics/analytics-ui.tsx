"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { AlertCircle, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { AnalyticsInterval, AnalyticsDateRange, StatusCount } from "@/lib/analytics";

/* -------------------------------------------------------------------------- */
/* Formatting helpers                                                          */
/* -------------------------------------------------------------------------- */

export function formatCurrencyCents(cents: number, currency = "USD"): string {
  const safe = Number.isFinite(cents) ? Math.max(0, cents) : 0;
  const code = currency.toUpperCase() === "USD" ? "USD" : "USD";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: code,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe / 100);
}

export function formatCompactCurrencyCents(cents: number): string {
  const safe = Number.isFinite(cents) ? Math.max(0, cents) : 0;
  const dollars = safe / 100;
  if (dollars >= 1_000_000) return `$${(dollars / 1_000_000).toFixed(dollars % 1_000_000 === 0 ? 0 : 1)}M`;
  if (dollars >= 1_000) return `$${(dollars / 1_000).toFixed(dollars % 1_000 === 0 ? 0 : 1)}k`;
  if (dollars >= 10) return `$${Math.round(dollars)}`;
  return `$${dollars.toFixed(2)}`;
}

export function formatInteger(value: number): string {
  const safe = Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;
  return new Intl.NumberFormat("en-US").format(safe);
}

export function formatPercent(part: number, total: number): string {
  if (!Number.isFinite(part) || !Number.isFinite(total) || total <= 0) return "0%";
  const pct = (Math.max(0, part) / total) * 100;
  if (pct > 0 && pct < 0.1) return "<0.1%";
  return `${pct.toFixed(pct >= 10 ? 0 : 1)}%`;
}

function parseUtcDate(value: string): Date | null {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatDateTime(value: string, includeTime = true): string {
  const date = parseUtcDate(value);
  if (!date) return value || "—";
  const options: Intl.DateTimeFormatOptions = includeTime
    ? {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "UTC",
        hour12: false,
      }
    : { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" };
  const formatted = new Intl.DateTimeFormat("en-US", options).format(date);
  return includeTime ? `${formatted} UTC` : formatted;
}

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const MONTHS_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function parseBucket(bucket: string, interval: AnalyticsInterval) {
  if (interval === "day") {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(bucket);
    if (!match) return null;
    const monthIndex = Number(match[2]) - 1;
    const day = Number(match[3]);
    if (monthIndex < 0 || monthIndex > 11) return null;
    return {
      year: match[1],
      monthIndex,
      day,
      week: null as string | null,
    };
  }
  if (interval === "week") {
    const match = /^(\d{4})-W(\d{2})$/.exec(bucket);
    if (!match) return null;
    return { year: match[1], monthIndex: null as number | null, day: null as number | null, week: match[2] };
  }
  const match = /^(\d{4})-(\d{2})$/.exec(bucket);
  if (!match) return null;
  const monthIndex = Number(match[2]) - 1;
  if (monthIndex < 0 || monthIndex > 11) return null;
  return { year: match[1], monthIndex, day: null as number | null, week: null as string | null };
}

export function formatBucketShort(bucket: string, interval: AnalyticsInterval): string {
  const parts = parseBucket(bucket, interval);
  if (!parts) return bucket;
  if (interval === "day") {
    return `${MONTHS_SHORT[parts.monthIndex ?? 0]} ${parts.day}`;
  }
  if (interval === "week") {
    return `W${parts.week}`;
  }
  return `${MONTHS_SHORT[parts.monthIndex ?? 0]} ${parts.year}`;
}

export function formatBucketLong(bucket: string, interval: AnalyticsInterval): string {
  const parts = parseBucket(bucket, interval);
  if (!parts) return bucket;
  if (interval === "day") {
    return `${MONTHS_SHORT[parts.monthIndex ?? 0]} ${parts.day}, ${parts.year}`;
  }
  if (interval === "week") {
    return `Week ${Number(parts.week)}, ${parts.year}`;
  }
  return `${MONTHS_LONG[parts.monthIndex ?? 0]} ${parts.year}`;
}

export function formatRangeLabel(range: Pick<AnalyticsDateRange, "from" | "to">): string {
  if (range.from && range.to) return `${range.from} to ${range.to} (UTC)`;
  if (range.from) return `From ${range.from} (UTC)`;
  if (range.to) return `Through ${range.to} (UTC)`;
  return "All time (UTC)";
}

export function intervalLabel(interval: AnalyticsInterval): string {
  if (interval === "day") return "Daily";
  if (interval === "week") return "Weekly";
  return "Monthly";
}

/* -------------------------------------------------------------------------- */
/* Status helpers                                                              */
/* -------------------------------------------------------------------------- */

export type StatusTone = "success" | "warning" | "danger" | "info" | "neutral";

const STATUS_TONES: Record<string, StatusTone> = {
  paid: "success",
  approved: "success",
  delivered: "success",
  pending: "warning",
  draft: "warning",
  shipped: "info",
  out_for_delivery: "info",
  failed: "danger",
  cancelled: "danger",
  rejected: "danger",
  expired: "danger",
};

export function statusTone(status: string): StatusTone {
  return STATUS_TONES[status] ?? "neutral";
}

export function statusLabel(status: string | null | undefined): string {
  if (!status) return "Unknown";
  const labels: Record<string, string> = {
    paid: "Paid",
    shipped: "Shipped",
    out_for_delivery: "Out for delivery",
    delivered: "Delivered",
    pending: "Pending",
    failed: "Failed",
    cancelled: "Cancelled",
    expired: "Expired",
    approved: "Approved",
    rejected: "Rejected",
    draft: "Draft",
    active: "Active",
    blocked: "Blocked",
  };
  if (labels[status]) return labels[status];
  return status
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

const TONE_CLASSES: Record<StatusTone, string> = {
  success: "bg-mint/15 text-ink",
  warning: "bg-amber/20 text-ink",
  danger: "bg-destructive/10 text-danger-brand",
  info: "bg-primary/10 text-primary",
  neutral: "bg-muted-surface text-muted-foreground",
};

const TONE_BAR_CLASSES: Record<StatusTone, string> = {
  success: "bg-mint",
  warning: "bg-amber",
  danger: "bg-danger-brand",
  info: "bg-primary",
  neutral: "bg-muted-foreground",
};

export function StatusPill({
  status,
  className,
}: {
  status: string | null | undefined;
  className?: string;
}) {
  const key = status ?? "unknown";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        TONE_CLASSES[statusTone(key)],
        className,
      )}
    >
      {statusLabel(key)}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* Layout primitives                                                           */
/* -------------------------------------------------------------------------- */

export function MetricCard({
  label,
  value,
  hint,
  icon,
  tone = "default",
  footer,
}: {
  label: string;
  value: string;
  hint?: string;
  icon?: ReactNode;
  tone?: "default" | "violet" | "mint" | "amber";
  footer?: ReactNode;
}) {
  const iconTone =
    tone === "violet"
      ? "bg-primary/10 text-primary"
      : tone === "mint"
        ? "bg-mint/15 text-ink"
        : tone === "amber"
          ? "bg-amber/20 text-ink"
          : "bg-muted-surface text-muted-foreground";

  return (
    <Card role="group" aria-label={label} className="min-w-0">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            {label}
          </p>
          {icon ? (
            <span
              aria-hidden="true"
              className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", iconTone)}
            >
              {icon}
            </span>
          ) : null}
        </div>
        <p className="mt-2 break-words font-display text-3xl font-semibold tabular-nums text-ink">
          {value}
        </p>
        {hint ? <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{hint}</p> : null}
        {footer ? <div className="mt-3">{footer}</div> : null}
      </CardContent>
    </Card>
  );
}

export function AnalyticsPanel({
  title,
  description,
  action,
  children,
  className,
  id,
}: {
  title: string;
  description?: string | undefined;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <Card role="region" aria-label={title} className={cn("min-w-0 overflow-hidden", className)} id={id}>
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <CardTitle>{title}</CardTitle>
          {description ? (
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{description}</p>
          ) : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </CardHeader>
      <CardContent className="min-w-0">{children}</CardContent>
    </Card>
  );
}

export function PageIntro({
  eyebrow,
  title,
  description,
  actions,
  backHref,
  backLabel,
}: {
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
  backHref?: string;
  backLabel?: string;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0 max-w-3xl">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-3 text-title">{title}</h1>
        <p className="mt-3 max-w-prose text-sm leading-relaxed text-muted-foreground">{description}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {actions}
        {backHref && backLabel ? (
          <Button asChild variant="outline" size="sm">
            <Link href={backHref}>{backLabel}</Link>
          </Button>
        ) : null}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* State primitives                                                            */
/* -------------------------------------------------------------------------- */

export function PageLoadingSkeleton({ label = "Loading analytics" }: { label?: string }) {
  return (
    <div className="page-shell py-16" aria-busy="true">
      <div role="status" aria-live="polite" className="sr-only">
        {label}…
      </div>
      <div aria-hidden="true">
        <div className="h-4 w-32 animate-pulse rounded bg-muted-surface" />
        <div className="mt-4 h-10 w-72 max-w-full animate-pulse rounded bg-muted-surface" />
        <div className="mt-3 h-4 w-full max-w-xl animate-pulse rounded bg-muted-surface" />
        <div className="mt-8 h-28 animate-pulse rounded-xl bg-muted-surface" />
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-32 animate-pulse rounded-xl bg-muted-surface" />
          ))}
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="h-72 animate-pulse rounded-xl bg-muted-surface" />
          <div className="h-72 animate-pulse rounded-xl bg-muted-surface" />
        </div>
        <div className="mt-6 h-64 animate-pulse rounded-xl bg-muted-surface" />
      </div>
    </div>
  );
}

export function AnalyticsLoadingSkeleton({ label = "Loading analytics" }: { label?: string }) {
  return (
    <div aria-busy="true" className="space-y-6">
      <div role="status" aria-live="polite" className="sr-only">
        {label}…
      </div>
      <div aria-hidden="true" className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-32 animate-pulse rounded-xl bg-muted-surface" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="h-80 animate-pulse rounded-xl bg-muted-surface" />
          <div className="h-80 animate-pulse rounded-xl bg-muted-surface" />
        </div>
        <div className="h-64 animate-pulse rounded-xl bg-muted-surface" />
      </div>
    </div>
  );
}

export function AnalyticsPanelLoading({
  label = "Loading analytics",
  rows = 4,
}: {
  label?: string;
  rows?: number;
}) {
  return (
    <div aria-busy="true" className="space-y-3">
      <div role="status" aria-live="polite" className="sr-only">
        {label}…
      </div>
      <div aria-hidden="true" className="space-y-3">
        <div className="h-8 w-48 max-w-full animate-pulse rounded bg-muted-surface" />
        {Array.from({ length: rows }).map((_, index) => (
          <div key={index} className="h-12 animate-pulse rounded-lg bg-muted-surface" />
        ))}
      </div>
    </div>
  );
}

export function AnalyticsErrorState({
  message,
  onRetry,
  title = "Could not load analytics",
}: {
  message: string;
  onRetry: () => void;
  title?: string;
}) {
  return (
    <Card role="alert" className="border-destructive/40">
      <CardContent className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 size-5 shrink-0 text-danger-brand" aria-hidden="true" />
          <div>
            <p className="font-semibold text-ink">{title}</p>
            <p className="mt-1 max-w-xl text-sm text-muted-foreground">{message}</p>
          </div>
        </div>
        <Button type="button" variant="outline" onClick={onRetry} className="gap-2">
          <RefreshCw className="size-4" aria-hidden="true" />
          Retry
        </Button>
      </CardContent>
    </Card>
  );
}

export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-lg border border-dashed border-line bg-muted-surface/40 px-5 py-8 text-center",
        className,
      )}
    >
      <h3 className="font-display text-lg font-semibold text-ink">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Ranked bars and status breakdowns                                          */
/* -------------------------------------------------------------------------- */

export type RankBarItem = {
  key: string;
  label: string;
  value: number;
  formattedValue: string;
  meta?: string;
  href?: string;
  tone?: "primary" | "mint" | "amber";
};

export function RankedBars({
  items,
  ariaLabel,
  emptyTitle,
  emptyDescription,
  emptyAction,
  barClassName,
}: {
  items: RankBarItem[];
  ariaLabel: string;
  emptyTitle: string;
  emptyDescription: string;
  emptyAction?: ReactNode;
  barClassName?: string;
}) {
  if (items.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />;
  }
  const max = Math.max(...items.map((item) => item.value), 1);
  return (
    <ol aria-label={ariaLabel} className="space-y-4">
      {items.map((item) => {
        const pct = item.value > 0 ? Math.max(2, Math.round((item.value / max) * 100)) : 0;
        const toneClass =
          item.tone === "mint" ? "bg-mint" : item.tone === "amber" ? "bg-amber" : "bg-primary";
        return (
          <li key={item.key} className="min-w-0">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <div className="min-w-0">
                {item.href ? (
                  <Link
                    href={item.href}
                    className="text-sm font-medium text-ink underline-offset-4 hover:text-primary hover:underline"
                  >
                    {item.label}
                  </Link>
                ) : (
                  <span className="text-sm font-medium text-ink">{item.label}</span>
                )}
                {item.meta ? (
                  <p className="mt-0.5 text-xs text-muted-foreground">{item.meta}</p>
                ) : null}
              </div>
              <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-ink">
                {item.formattedValue}
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted-surface" aria-hidden="true">
              <div
                className={cn("h-full rounded-full", toneClass, barClassName)}
                style={{ width: `${pct}%` }}
              />
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function PaginationControls({
  page,
  totalPages,
  total,
  noun,
  onPrevious,
  onNext,
  busy = false,
}: {
  page: number;
  totalPages: number;
  total: number;
  noun: string;
  onPrevious: () => void;
  onNext: () => void;
  busy?: boolean;
}) {
  const safeTotalPages = Math.max(1, totalPages);
  const current = Math.min(Math.max(1, page), safeTotalPages);
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
      <p className="text-xs text-muted-foreground">
        Page <span className="font-medium text-ink">{current}</span> of {safeTotalPages} ·{" "}
        {formatInteger(total)} {noun}
      </p>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onPrevious}
          disabled={busy || current <= 1}
        >
          Previous
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onNext}
          disabled={busy || current >= safeTotalPages}
        >
          Next
        </Button>
      </div>
    </div>
  );
}

export function StatusBreakdown({
  counts,
  total,
  emptyLabel = "No orders in this range yet.",
  showWhenEmpty = false,
}: {
  counts: StatusCount[];
  total: number;
  emptyLabel?: string;
  showWhenEmpty?: boolean;
}) {
  const filtered = showWhenEmpty ? counts : counts.filter((item) => item.count > 0);
  if (total <= 0 || filtered.length === 0) {
    return <p className="rounded-lg bg-muted-surface/50 px-4 py-3 text-sm text-muted-foreground">{emptyLabel}</p>;
  }
  const denominator = total > 0 ? total : filtered.reduce((sum, item) => sum + item.count, 0);
  return (
    <ul aria-label="Status distribution" className="space-y-3">
      {filtered.map((item) => {
        const pct = denominator > 0 ? Math.round((item.count / denominator) * 100) : 0;
        const tone = statusTone(item.status);
        return (
          <li key={item.status} className="min-w-0">
            <div className="flex items-center justify-between gap-3 text-sm">
              <StatusPill status={item.status} />
              <span className="font-mono text-xs tabular-nums text-muted-foreground">
                {formatInteger(item.count)} · {formatPercent(item.count, denominator)}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted-surface" aria-hidden="true">
              <div
                className={cn("h-full rounded-full", TONE_BAR_CLASSES[tone])}
                style={{ width: `${pct}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
