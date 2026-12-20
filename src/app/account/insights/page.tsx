"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, Receipt, ShoppingBag, TrendingUp, Wallet } from "lucide-react";

import { AnalyticsFilterBar, ExportCsvButton } from "@/components/analytics/analytics-controls";
import {
  CategoryBreakdownPanel,
  TrendChartPanel,
  buildBuyerSpendingPoints,
} from "@/components/analytics/analytics-charts";
import {
  AnalyticsErrorState,
  AnalyticsLoadingSkeleton,
  AnalyticsPanel,
  EmptyState,
  MetricCard,
  PageIntro,
  PageLoadingSkeleton,
  StatusBreakdown,
  StatusPill,
  formatCurrencyCents,
  formatDateTime,
  formatInteger,
  formatRangeLabel,
  intervalLabel,
} from "@/components/analytics/analytics-ui";
import { useAnalyticsResource } from "@/components/analytics/use-analytics-resource";
import { useSession } from "@/components/auth/session-provider";
import { Button } from "@/components/ui/button";
import {
  type AnalyticsFilterState,
  fetchBuyerOverview,
} from "@/lib/analytics";

const DEFAULT_FILTERS: AnalyticsFilterState = { from: "", to: "", interval: "month" };

export default function BuyerInsightsPage() {
  const { user, loading } = useSession();
  const router = useRouter();

  const [draft, setDraft] = useState<AnalyticsFilterState>(DEFAULT_FILTERS);
  const [applied, setApplied] = useState<AnalyticsFilterState>(DEFAULT_FILTERS);

  const isAuthorized = Boolean(
    user && user.role === "buyer" && user.status !== "blocked",
  );

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/sign-in");
      return;
    }
    if (user.status === "blocked") {
      router.replace("/blocked");
      return;
    }
    if (user.role !== "buyer") {
      router.replace("/account");
    }
  }, [loading, user, router]);

  const handleApply = useCallback((next: AnalyticsFilterState) => {
    setDraft(next);
    setApplied(next);
  }, []);

  const resetToAllTime = useCallback(() => {
    handleApply({ from: "", to: "", interval: "month" });
  }, [handleApply]);

  const loadOverview = useCallback(
    () =>
      fetchBuyerOverview({
        from: applied.from,
        to: applied.to,
        interval: applied.interval,
      }),
    [applied.from, applied.to, applied.interval],
  );

  const overview = useAnalyticsResource(isAuthorized, isAuthorized ? loadOverview : null);

  if (loading || !user || user.role !== "buyer" || user.status === "blocked") {
    return <PageLoadingSkeleton label="Checking buyer insights access" />;
  }

  const data = overview.data;

  return (
    <div className="page-shell py-16">
      <div className="space-y-6">
        <PageIntro
          eyebrow="Buyer insights"
          title="Purchase insights"
          description="Private spending insights derived only from your own orders and wishlist. Paid spending counts paid-like orders (paid, shipped, out for delivery, delivered) and excludes pending, failed, cancelled, and expired orders. Payment credentials, seller details, and internal platform splits are never requested or shown."
          actions={
            <>
              <Button asChild variant="outline" size="sm">
                <Link href="/account">Dashboard</Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href="/account/wishlist">
                  <Heart className="size-4" aria-hidden="true" />
                  Wishlist
                </Link>
              </Button>
            </>
          }
        />

        <AnalyticsFilterBar
          draft={draft}
          applied={applied}
          onDraftChange={setDraft}
          onApply={handleApply}
          showInterval
          busy={overview.loading}
        />

        <section aria-label="Purchase insights" className="space-y-6">
          {overview.error ? (
            <AnalyticsErrorState
              title="Could not load buyer insights"
              message={overview.error}
              onRetry={overview.retry}
            />
          ) : overview.loading && !data ? (
            <AnalyticsLoadingSkeleton label="Loading buyer insights" />
          ) : data ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <p>
                  Snapshot generated {formatDateTime(data.generatedAt)}. Order history, spending,
                  status mix, and categories respect the selected range; wishlist summary is
                  lifetime.
                </p>
                <p>
                  {formatRangeLabel(data.range)} ·{" "}
                  {intervalLabel(data.interval).toLowerCase()} grouping
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <MetricCard
                  label="Total spending"
                  value={formatCurrencyCents(
                    data.summary.totalSpendingCents,
                    data.summary.currency,
                  )}
                  icon={<Wallet className="size-4" aria-hidden="true" />}
                  tone="violet"
                  hint={`${formatInteger(data.summary.successfulPurchases)} successful ${data.summary.successfulPurchases === 1 ? "purchase" : "purchases"} in this range`}
                />
                <MetricCard
                  label="Successful purchases"
                  value={formatInteger(data.summary.successfulPurchases)}
                  icon={<ShoppingBag className="size-4" aria-hidden="true" />}
                  tone="mint"
                  hint="Paid, shipped, out for delivery, or delivered orders."
                />
                <MetricCard
                  label="Average order value"
                  value={formatCurrencyCents(
                    data.summary.averageOrderValueCents,
                    data.summary.currency,
                  )}
                  icon={<TrendingUp className="size-4" aria-hidden="true" />}
                  hint="Total paid spending divided by successful purchases."
                />
                <MetricCard
                  label="All orders in range"
                  value={formatInteger(data.summary.totalOrders)}
                  icon={<Receipt className="size-4" aria-hidden="true" />}
                  hint={`${formatInteger(data.summary.pendingOrders)} pending · ${formatInteger(data.summary.failedOrders)} failed · ${formatInteger(data.summary.cancelledOrders)} cancelled · ${formatInteger(data.summary.expiredOrders)} expired`}
                />
              </div>

              <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
                <TrendChartPanel
                  title="Spending trend"
                  description={`${intervalLabel(data.interval)} paid spending · ${formatRangeLabel(data.range)}`}
                  interval={data.interval}
                  points={buildBuyerSpendingPoints(data.spendingSeries, data.interval)}
                  series={[{ key: "spendingCents", label: "Spending", color: "var(--violet)" }]}
                  emptyTitle="No paid purchases in this range"
                  emptyDescription="Your spending trend appears after an order reaches paid, shipped, out for delivery, or delivered."
                  emptyAction={
                    <Button asChild variant="outline" size="sm">
                      <Link href="/explore">Explore products</Link>
                    </Button>
                  }
                  action={
                    <ExportCsvButton
                      scope="buyer"
                      dataset="spending"
                      from={applied.from}
                      to={applied.to}
                      interval={applied.interval}
                      label="Export spending CSV"
                    />
                  }
                  footnote={`Total spending in this range: ${formatCurrencyCents(data.summary.totalSpendingCents, data.summary.currency)} across ${formatInteger(data.summary.successfulPurchases)} successful ${data.summary.successfulPurchases === 1 ? "purchase" : "purchases"}.`}
                />

                <AnalyticsPanel
                  title="Order status breakdown"
                  description={`All of your orders in this range (${formatInteger(data.summary.totalOrders)} total).`}
                >
                  <StatusBreakdown
                    counts={data.statusDistribution}
                    total={data.summary.totalOrders}
                    emptyLabel="No orders in this range yet."
                    showWhenEmpty
                  />
                </AnalyticsPanel>
              </div>

              <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
                <CategoryBreakdownPanel
                  title="Category insights"
                  description="Paid spending by product category in the selected range."
                  ariaLabel="Spending by category ranked by amount"
                  items={data.categories.map((category, index) => ({
                    key: category.categoryId ?? `uncategorized-${index}`,
                    label: category.name,
                    value: category.spendingCents,
                    formattedValue: formatCurrencyCents(
                      category.spendingCents,
                      data.summary.currency,
                    ),
                    meta: `${formatInteger(category.paidOrders)} paid ${category.paidOrders === 1 ? "purchase" : "purchases"}`,
                    tone: "primary",
                  }))}
                  emptyTitle="No category insights in this range"
                  emptyDescription="Category insights appear after paid purchases in the selected range."
                  emptyAction={
                    <Button asChild variant="outline" size="sm">
                      <Link href="/explore">Explore products</Link>
                    </Button>
                  }
                />

                <AnalyticsPanel
                  title="Wishlist summary"
                  description={`Lifetime saved items (${formatInteger(data.wishlist.total)} total).`}
                >
                  {data.wishlist.recent.length === 0 ? (
                    <EmptyState
                      title="Your wishlist is empty"
                      description="Save products you are considering and they will appear here."
                      action={
                        <Button asChild variant="outline" size="sm">
                          <Link href="/explore">Explore products</Link>
                        </Button>
                      }
                    />
                  ) : (
                    <ul aria-label="Wishlist items" className="divide-y divide-line">
                      {data.wishlist.recent.map((item) => {
                        const canLink = item.status === "approved" && Boolean(item.slug);
                        return (
                          <li
                            key={item.productId}
                            className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                          >
                            <div className="min-w-0 flex-1">
                              {canLink && item.slug ? (
                                <Link
                                  href={`/products/${item.slug}`}
                                  className="block truncate text-sm font-medium text-ink underline-offset-4 hover:text-primary hover:underline"
                                >
                                  {item.title}
                                </Link>
                              ) : (
                                <p className="truncate text-sm font-medium text-ink">
                                  {item.title}
                                </p>
                              )}
                              <p className="mt-1 text-xs text-muted-foreground">
                                {item.categoryName ?? "Uncategorized"} · Added{" "}
                                {formatDateTime(item.addedAt, false)}
                              </p>
                              {item.status && item.status !== "approved" ? (
                                <div className="mt-1.5">
                                  <StatusPill status={item.status} />
                                </div>
                              ) : null}
                            </div>
                            <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-ink">
                              {formatCurrencyCents(item.priceCents, data.summary.currency)}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </AnalyticsPanel>
              </div>

              <AnalyticsPanel
                title="Recent orders"
                description="Latest orders in the selected range, newest first."
                action={
                  <ExportCsvButton
                    scope="buyer"
                    dataset="orders"
                    from={applied.from}
                    to={applied.to}
                    label="Export purchase history CSV"
                  />
                }
              >
                {data.recentOrders.length === 0 ? (
                  <EmptyState
                    title="No orders in this range"
                    description="Try a wider date range, or explore the catalog to find your next purchase."
                    action={
                      <div className="flex flex-wrap justify-center gap-2">
                        <Button type="button" variant="outline" size="sm" onClick={resetToAllTime}>
                          Show all time
                        </Button>
                        <Button asChild variant="outline" size="sm">
                          <Link href="/explore">Explore products</Link>
                        </Button>
                      </div>
                    }
                  />
                ) : (
                  <div
                    role="region"
                    aria-label="Buyer recent orders table"
                    tabIndex={0}
                    className="overflow-x-auto"
                  >
                    <table className="w-full min-w-[640px] border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-line text-left text-xs font-semibold text-muted-foreground">
                          <th scope="col" className="pb-3 pr-4">Order</th>
                          <th scope="col" className="pb-3 pr-4">Product</th>
                          <th scope="col" className="pb-3 pr-4">Status</th>
                          <th scope="col" className="pb-3 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.recentOrders.map((order) => (
                          <tr key={order.id} className="border-b border-line/70 last:border-b-0">
                            <td className="py-3 pr-4 align-top">
                              <p className="font-mono text-xs text-ink">#{order.id.slice(-6)}</p>
                              <p className="mt-0.5 whitespace-nowrap text-xs text-muted-foreground">
                                {formatDateTime(order.createdAt)}
                              </p>
                            </td>
                            <td className="py-3 pr-4 align-top">
                              {order.product?.slug ? (
                                <Link
                                  href={`/products/${order.product.slug}`}
                                  className="block max-w-[260px] truncate font-medium text-ink underline-offset-4 hover:text-primary hover:underline"
                                >
                                  {order.product.title}
                                </Link>
                              ) : (
                                <p className="max-w-[260px] truncate font-medium text-ink">
                                  {order.product?.title ?? "Unavailable product"}
                                </p>
                              )}
                            </td>
                            <td className="py-3 pr-4 align-top">
                              <StatusPill status={order.status} />
                            </td>
                            <td className="py-3 text-right align-top font-mono text-xs tabular-nums text-ink">
                              {formatCurrencyCents(order.amountCents, data.summary.currency)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </AnalyticsPanel>
            </>
          ) : null}
        </section>
      </div>
    </div>
  );
}
