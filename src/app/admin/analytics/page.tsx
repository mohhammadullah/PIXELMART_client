"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  DollarSign,
  Package,
  Percent,
  Receipt,
  ShoppingCart,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";

import { ExportCsvButton, AnalyticsFilterBar } from "@/components/analytics/analytics-controls";
import {
  TrendChartPanel,
  buildSalesTrendPoints,
} from "@/components/analytics/analytics-charts";
import {
  AnalyticsErrorState,
  AnalyticsLoadingSkeleton,
  AnalyticsPanel,
  EmptyState,
  MetricCard,
  PageIntro,
  PageLoadingSkeleton,
  PaginationControls,
  RankedBars,
  StatusBreakdown,
  StatusPill,
  formatCurrencyCents,
  formatDateTime,
  formatInteger,
  formatRangeLabel,
  intervalLabel,
  statusLabel,
} from "@/components/analytics/analytics-ui";
import { useAnalyticsResource } from "@/components/analytics/use-analytics-resource";
import { useSession } from "@/components/auth/session-provider";
import { Button } from "@/components/ui/button";
import {
  type AnalyticsFilterState,
  fetchAdminOverview,
  fetchAdminProducts,
  fetchAdminSales,
} from "@/lib/analytics";

const DEFAULT_FILTERS: AnalyticsFilterState = { from: "", to: "", interval: "month" };
const ORDERS_PAGE_SIZE = 10;
const PRODUCTS_PAGE_SIZE = 10;

const SALES_SERIES = [
  { key: "grossSalesCents", label: "Gross sales", color: "var(--violet)" },
  { key: "sellerEarningsCents", label: "Seller earnings", color: "var(--mint)" },
  { key: "platformCommissionCents", label: "Platform commission", color: "var(--amber)" },
];

export default function AdminAnalyticsPage() {
  const { user, loading } = useSession();
  const router = useRouter();

  const [draft, setDraft] = useState<AnalyticsFilterState>(DEFAULT_FILTERS);
  const [applied, setApplied] = useState<AnalyticsFilterState>(DEFAULT_FILTERS);
  const [salesPage, setSalesPage] = useState(1);
  const [productsPage, setProductsPage] = useState(1);

  const isAuthorized = Boolean(
    user && user.role === "admin" && user.status !== "blocked",
  );

  useEffect(() => {
    if (loading) return;
    if (user?.status === "blocked") {
      router.replace("/blocked");
      return;
    }
    if (!user || user.role !== "admin") {
      router.replace("/account");
    }
  }, [loading, user, router]);

  const handleApply = useCallback((next: AnalyticsFilterState) => {
    setDraft(next);
    setApplied(next);
    setSalesPage(1);
    setProductsPage(1);
  }, []);

  const resetToAllTime = useCallback(() => {
    handleApply({ from: "", to: "", interval: "month" });
  }, [handleApply]);

  const loadOverview = useCallback(
    () => fetchAdminOverview({ from: applied.from, to: applied.to }),
    [applied.from, applied.to],
  );
  const loadSales = useCallback(
    () =>
      fetchAdminSales({
        from: applied.from,
        to: applied.to,
        interval: applied.interval,
        page: salesPage,
        limit: ORDERS_PAGE_SIZE,
      }),
    [applied.from, applied.to, applied.interval, salesPage],
  );
  const loadProducts = useCallback(
    () =>
      fetchAdminProducts({
        from: applied.from,
        to: applied.to,
        page: productsPage,
        limit: PRODUCTS_PAGE_SIZE,
      }),
    [applied.from, applied.to, productsPage],
  );

  const overview = useAnalyticsResource(isAuthorized, isAuthorized ? loadOverview : null);
  const sales = useAnalyticsResource(isAuthorized, isAuthorized ? loadSales : null);
  const products = useAnalyticsResource(isAuthorized, isAuthorized ? loadProducts : null);

  if (loading || !user || user.role !== "admin" || user.status === "blocked") {
    return <PageLoadingSkeleton label="Checking admin analytics access" />;
  }

  const data = overview.data;
  const salesData = sales.data;
  const productsData = products.data;
  const busy = overview.loading || sales.loading || products.loading;

  return (
    <div className="page-shell py-16">
      <div className="space-y-6">
        <PageIntro
          eyebrow="Admin analytics"
          title="Marketplace analytics"
          description="Real marketplace metrics aggregated from persisted users, products, and orders. Gross sales, commission, and seller earnings only count paid-like orders (paid, shipped, out for delivery, delivered) and always exclude pending, failed, cancelled, and expired orders."
          actions={
            <>
              <Button asChild variant="outline" size="sm">
                <Link href="/admin/users">User management</Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href="/admin/products">Product catalog</Link>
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
          busy={busy}
        />

        {/* Overview ------------------------------------------------------- */}
        <section aria-label="Marketplace overview" className="space-y-6">
          {overview.error ? (
            <AnalyticsErrorState
              title="Could not load marketplace overview"
              message={overview.error}
              onRetry={overview.retry}
            />
          ) : overview.loading && !data ? (
            <AnalyticsLoadingSkeleton label="Loading marketplace overview" />
          ) : data ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <p>
                  Snapshot generated {formatDateTime(data.generatedAt)}. Users and catalog counts are
                  lifetime totals; orders and financials respect the selected range.
                </p>
                <p>{formatRangeLabel(data.range)}</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <MetricCard
                  label="Registered users"
                  value={formatInteger(data.users.total)}
                  icon={<Users className="size-4" aria-hidden="true" />}
                  tone="violet"
                  hint={`${formatInteger(data.users.buyers)} buyers · ${formatInteger(data.users.sellers)} sellers · ${formatInteger(data.users.admins)} admins`}
                  footer={
                    <p className="text-xs text-muted-foreground">
                      {formatInteger(data.users.active)} active · {formatInteger(data.users.blocked)} blocked
                    </p>
                  }
                />
                <MetricCard
                  label="Catalog products"
                  value={formatInteger(data.products.total)}
                  icon={<Package className="size-4" aria-hidden="true" />}
                  tone="mint"
                  hint={`${formatInteger(data.products.approved)} approved · ${formatInteger(data.products.pending)} pending · ${formatInteger(data.products.draft)} draft · ${formatInteger(data.products.rejected)} rejected`}
                />
                <MetricCard
                  label="Orders in range"
                  value={formatInteger(data.orders.total)}
                  icon={<ShoppingCart className="size-4" aria-hidden="true" />}
                  hint={`${formatInteger(data.orders.paid)} paid-like · ${formatInteger(data.orders.pending)} pending · ${formatInteger(data.orders.failed)} failed · ${formatInteger(data.orders.cancelled)} cancelled · ${formatInteger(data.orders.expired)} expired`}
                />
                <MetricCard
                  label="Gross sales"
                  value={formatCurrencyCents(data.financials.grossSalesCents, data.financials.currency)}
                  icon={<DollarSign className="size-4" aria-hidden="true" />}
                  tone="violet"
                  hint={`${formatInteger(data.financials.paidOrders)} paid-like orders counted`}
                />
                <MetricCard
                  label="Platform commission (10%)"
                  value={formatCurrencyCents(
                    data.financials.platformCommissionCents,
                    data.financials.currency,
                  )}
                  icon={<Percent className="size-4" aria-hidden="true" />}
                  tone="amber"
                  hint="Sum of persisted commissionCents on paid-like orders."
                />
                <MetricCard
                  label="Seller earnings (90%)"
                  value={formatCurrencyCents(
                    data.financials.sellerEarningsCents,
                    data.financials.currency,
                  )}
                  icon={<Wallet className="size-4" aria-hidden="true" />}
                  tone="mint"
                  hint="Sum of persisted sellerShareCents on paid-like orders."
                />
                <MetricCard
                  label="Average order value"
                  value={formatCurrencyCents(
                    data.financials.averageOrderValueCents,
                    data.financials.currency,
                  )}
                  icon={<TrendingUp className="size-4" aria-hidden="true" />}
                  hint="Gross sales divided by paid-like orders."
                />
                <MetricCard
                  label="Paid orders"
                  value={formatInteger(data.financials.paidOrders)}
                  icon={<Receipt className="size-4" aria-hidden="true" />}
                  tone="mint"
                  hint="Paid, shipped, out for delivery, or delivered orders."
                />
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <AnalyticsPanel
                  title="Order status distribution"
                  description={`All orders in the selected range (${formatInteger(data.orders.total)} total).`}
                >
                  <StatusBreakdown
                    counts={data.orders.statusDistribution}
                    total={data.orders.total}
                    emptyLabel="No orders in this range yet."
                    showWhenEmpty
                  />
                </AnalyticsPanel>
                <AnalyticsPanel
                  title="Catalog approval status"
                  description={`Lifetime product lifecycle across ${formatInteger(data.products.total)} products.`}
                >
                  <StatusBreakdown
                    counts={data.products.statusDistribution}
                    total={data.products.total}
                    emptyLabel="No products in the catalog yet."
                    showWhenEmpty
                  />
                </AnalyticsPanel>
              </div>

              <AnalyticsPanel
                title="Recent orders"
                description="Five most recent orders in the selected range, newest first."
              >
                {data.recentOrders.length === 0 ? (
                  <EmptyState
                    title="No recent orders"
                    description="Orders appear here as soon as buyers check out in the selected range."
                    action={
                      <Button type="button" variant="outline" size="sm" onClick={resetToAllTime}>
                        Show all time
                      </Button>
                    }
                  />
                ) : (
                  <div
                    role="region"
                    aria-label="Recent orders table"
                    tabIndex={0}
                    className="overflow-x-auto"
                  >
                    <table className="w-full min-w-[640px] border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-line text-left text-xs font-semibold text-muted-foreground">
                          <th scope="col" className="pb-3 pr-4">Order</th>
                          <th scope="col" className="pb-3 pr-4">Product</th>
                          <th scope="col" className="pb-3 pr-4">Status</th>
                          <th scope="col" className="pb-3 pr-4 text-right">Amount</th>
                          <th scope="col" className="pb-3 pr-4 text-right">Commission</th>
                          <th scope="col" className="pb-3 text-right">Seller share</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.recentOrders.map((order) => (
                          <tr key={order.id} className="border-b border-line/70 last:border-b-0">
                            <td className="py-3 pr-4 align-top">
                              <p className="font-mono text-xs text-ink">#{order.id.slice(-6)}</p>
                              <p className="mt-0.5 text-xs text-muted-foreground">
                                {formatDateTime(order.createdAt)}
                              </p>
                            </td>
                            <td className="py-3 pr-4 align-top">
                              <p className="max-w-[220px] truncate font-medium text-ink">
                                {order.product?.title ?? "Unavailable product"}
                              </p>
                            </td>
                            <td className="py-3 pr-4 align-top">
                              <StatusPill status={order.status} />
                            </td>
                            <td className="py-3 pr-4 text-right align-top font-mono text-xs tabular-nums text-ink">
                              {formatCurrencyCents(order.amountCents)}
                            </td>
                            <td className="py-3 pr-4 text-right align-top font-mono text-xs tabular-nums text-muted-foreground">
                              {formatCurrencyCents(order.commissionCents)}
                            </td>
                            <td className="py-3 text-right align-top font-mono text-xs tabular-nums text-muted-foreground">
                              {formatCurrencyCents(order.sellerShareCents)}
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

        {/* Sales & revenue ------------------------------------------------ */}
        <section aria-label="Sales and revenue" className="space-y-6">
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink">Sales &amp; revenue</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Paid-like revenue trends, status mix, and paginated orders for the selected range.
            </p>
          </div>

          {sales.error ? (
            <AnalyticsErrorState
              title="Could not load sales analytics"
              message={sales.error}
              onRetry={sales.retry}
            />
          ) : sales.loading && !salesData ? (
            <AnalyticsLoadingSkeleton label="Loading sales analytics" />
          ) : salesData ? (
            <>
              <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
                <TrendChartPanel
                  title="Sales & revenue trend"
                  description={`${intervalLabel(salesData.interval)} paid-like order totals · ${formatRangeLabel(salesData.range)}`}
                  interval={salesData.interval}
                  points={buildSalesTrendPoints(salesData.series, salesData.interval)}
                  series={SALES_SERIES}
                  emptyTitle="No paid sales in this range"
                  emptyDescription="Gross sales, platform commission, and seller earnings appear once orders reach paid, shipped, out for delivery, or delivered."
                  action={
                    <ExportCsvButton
                      scope="admin"
                      dataset="sales"
                      from={applied.from}
                      to={applied.to}
                      interval={applied.interval}
                      label="Export sales CSV"
                    />
                  }
                  footnote={`Totals in this range: ${formatCurrencyCents(salesData.summary.grossSalesCents)} gross = ${formatCurrencyCents(salesData.summary.platformCommissionCents)} platform commission + ${formatCurrencyCents(salesData.summary.sellerEarningsCents)} seller earnings across ${formatInteger(salesData.summary.paidOrders)} paid-like orders (${formatCurrencyCents(salesData.summary.averageOrderValueCents)} average).`}
                />
                <AnalyticsPanel
                  title="Order status mix"
                  description={`Orders in range by lifecycle status (${formatInteger(salesData.orders.total)} total).`}
                >
                  <StatusBreakdown
                    counts={salesData.statusDistribution}
                    total={salesData.orders.total}
                    emptyLabel="No orders in this range yet."
                    showWhenEmpty
                  />
                </AnalyticsPanel>
              </div>

              <AnalyticsPanel
                title="Orders in selected range"
                description={`All orders, newest first · page ${salesData.orders.page} of ${Math.max(1, salesData.orders.totalPages)}`}
                action={
                  <ExportCsvButton
                    scope="admin"
                    dataset="orders"
                    from={applied.from}
                    to={applied.to}
                    label="Export orders CSV"
                  />
                }
              >
                {salesData.orders.items.length === 0 ? (
                  <EmptyState
                    title="No orders in this range"
                    description="Try a wider date range or show all-time orders to inspect earlier activity."
                    action={
                      <Button type="button" variant="outline" size="sm" onClick={resetToAllTime}>
                        Show all time
                      </Button>
                    }
                  />
                ) : (
                  <>
                    <div
                      role="region"
                      aria-label="Orders table"
                      tabIndex={0}
                      className="overflow-x-auto"
                    >
                      <table className="w-full min-w-[760px] border-collapse text-sm">
                        <thead>
                          <tr className="border-b border-line text-left text-xs font-semibold text-muted-foreground">
                            <th scope="col" className="pb-3 pr-4">Order</th>
                            <th scope="col" className="pb-3 pr-4">Product</th>
                            <th scope="col" className="pb-3 pr-4">Status</th>
                            <th scope="col" className="pb-3 pr-4 text-right">Amount</th>
                            <th scope="col" className="pb-3 pr-4 text-right">Platform commission</th>
                            <th scope="col" className="pb-3 text-right">Seller earnings</th>
                          </tr>
                        </thead>
                        <tbody>
                          {salesData.orders.items.map((order) => (
                            <tr key={order.id} className="border-b border-line/70 last:border-b-0">
                              <td className="py-3 pr-4 align-top">
                                <p className="font-mono text-xs text-ink">#{order.id.slice(-6)}</p>
                                <p className="mt-0.5 whitespace-nowrap text-xs text-muted-foreground">
                                  {formatDateTime(order.createdAt)}
                                </p>
                              </td>
                              <td className="py-3 pr-4 align-top">
                                <p className="max-w-[220px] truncate font-medium text-ink">
                                  {order.product?.title ?? "Unavailable product"}
                                </p>
                              </td>
                              <td className="py-3 pr-4 align-top">
                                <StatusPill status={order.status} />
                              </td>
                              <td className="py-3 pr-4 text-right align-top font-mono text-xs tabular-nums text-ink">
                                {formatCurrencyCents(order.amountCents)}
                              </td>
                              <td className="py-3 pr-4 text-right align-top font-mono text-xs tabular-nums text-muted-foreground">
                                {formatCurrencyCents(order.commissionCents)}
                              </td>
                              <td className="py-3 text-right align-top font-mono text-xs tabular-nums text-muted-foreground">
                                {formatCurrencyCents(order.sellerShareCents)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <PaginationControls
                      page={salesData.orders.page}
                      totalPages={salesData.orders.totalPages}
                      total={salesData.orders.total}
                      noun="orders"
                      busy={sales.loading}
                      onPrevious={() => setSalesPage((page) => Math.max(1, page - 1))}
                      onNext={() => setSalesPage((page) => page + 1)}
                    />
                  </>
                )}
              </AnalyticsPanel>
            </>
          ) : null}
        </section>

        {/* Products & categories ------------------------------------------ */}
        <section aria-label="Product and category performance" className="space-y-6">
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink">
              Products &amp; category performance
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Catalog-wide product and category rankings based on paid-like orders in the selected
              range.
            </p>
          </div>

          {products.error ? (
            <AnalyticsErrorState
              title="Could not load product analytics"
              message={products.error}
              onRetry={products.retry}
            />
          ) : products.loading && !productsData ? (
            <AnalyticsLoadingSkeleton label="Loading product analytics" />
          ) : productsData ? (
            <>
              <AnalyticsPanel
                title="Product performance"
                description={`Ranked by gross sales, then paid orders · page ${productsData.page} of ${Math.max(1, productsData.totalPages)} · ${formatInteger(productsData.total)} products`}
                action={
                  <ExportCsvButton
                    scope="admin"
                    dataset="products"
                    from={applied.from}
                    to={applied.to}
                    label="Export products CSV"
                  />
                }
              >
                {productsData.products.length === 0 ? (
                  <EmptyState
                    title="No products in the catalog"
                    description="Once sellers publish products they appear in the performance ranking."
                  />
                ) : (
                  <>
                    <div
                      role="region"
                      aria-label="Product performance table"
                      tabIndex={0}
                      className="overflow-x-auto"
                    >
                      <table className="w-full min-w-[760px] border-collapse text-sm">
                        <thead>
                          <tr className="border-b border-line text-left text-xs font-semibold text-muted-foreground">
                            <th scope="col" className="pb-3 pr-4">Product</th>
                            <th scope="col" className="pb-3 pr-4">Category</th>
                            <th scope="col" className="pb-3 pr-4">Status</th>
                            <th scope="col" className="pb-3 pr-4 text-right">Paid orders</th>
                            <th scope="col" className="pb-3 pr-4 text-right">Gross sales</th>
                            <th scope="col" className="pb-3 pr-4 text-right">Commission</th>
                            <th scope="col" className="pb-3 text-right">Seller earnings</th>
                          </tr>
                        </thead>
                        <tbody>
                          {productsData.products.map((product) => (
                            <tr key={product.productId} className="border-b border-line/70 last:border-b-0">
                              <td className="py-3 pr-4 align-top">
                                <p className="max-w-[220px] truncate font-medium text-ink">
                                  {product.title}
                                </p>
                                {product.slug ? (
                                  <p className="mt-0.5 max-w-[200px] truncate font-mono text-xs text-muted-foreground">
                                    {product.slug}
                                  </p>
                                ) : null}
                              </td>
                              <td className="py-3 pr-4 align-top text-muted-foreground">
                                {product.category?.name ?? "Uncategorized"}
                              </td>
                              <td className="py-3 pr-4 align-top">
                                <StatusPill status={product.status} />
                              </td>
                              <td className="py-3 pr-4 text-right align-top font-mono text-xs tabular-nums text-ink">
                                {formatInteger(product.paidOrders)}
                              </td>
                              <td className="py-3 pr-4 text-right align-top font-mono text-xs tabular-nums text-ink">
                                {formatCurrencyCents(product.grossSalesCents)}
                              </td>
                              <td className="py-3 pr-4 text-right align-top font-mono text-xs tabular-nums text-muted-foreground">
                                {formatCurrencyCents(product.platformCommissionCents)}
                              </td>
                              <td className="py-3 text-right align-top font-mono text-xs tabular-nums text-muted-foreground">
                                {formatCurrencyCents(product.sellerEarningsCents)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <PaginationControls
                      page={productsData.page}
                      totalPages={productsData.totalPages}
                      total={productsData.total}
                      noun="products"
                      busy={products.loading}
                      onPrevious={() => setProductsPage((page) => Math.max(1, page - 1))}
                      onNext={() => setProductsPage((page) => page + 1)}
                    />
                  </>
                )}
              </AnalyticsPanel>

              <div className="grid gap-6 xl:grid-cols-[1.3fr_0.7fr]">
                <AnalyticsPanel
                  title="Category performance"
                  description="Paid-like gross sales by product category in the selected range."
                  action={
                    <ExportCsvButton
                      scope="admin"
                      dataset="categories"
                      from={applied.from}
                      to={applied.to}
                      label="Export categories CSV"
                    />
                  }
                >
                  <RankedBars
                    ariaLabel="Category performance ranked by gross sales"
                    items={productsData.categories.map((category, index) => ({
                      key: category.categoryId ?? `uncategorized-${index}`,
                      label: category.name,
                      value: category.grossSalesCents,
                      formattedValue: formatCurrencyCents(category.grossSalesCents),
                      meta: `${formatInteger(category.paidOrders)} paid orders · ${formatCurrencyCents(category.platformCommissionCents)} commission · ${formatCurrencyCents(category.sellerEarningsCents)} seller earnings`,
                      tone: "primary",
                    }))}
                    emptyTitle="No category sales in this range"
                    emptyDescription="Category rankings appear once paid-like orders exist in the selected range."
                    emptyAction={
                      <Button type="button" variant="outline" size="sm" onClick={resetToAllTime}>
                        Show all time
                      </Button>
                    }
                  />
                </AnalyticsPanel>

                <AnalyticsPanel
                  title="Status reference"
                  description="How order lifecycle statuses count toward revenue."
                >
                  <dl className="space-y-3 text-sm">
                    <div className="rounded-lg bg-muted-surface/50 p-3">
                      <dt className="font-semibold text-ink">Counted as paid revenue</dt>
                      <dd className="mt-1.5 flex flex-wrap gap-1.5">
                        {["paid", "shipped", "out_for_delivery", "delivered"].map((status) => (
                          <StatusPill key={status} status={status} />
                        ))}
                      </dd>
                      <dd className="mt-2 text-xs leading-relaxed text-muted-foreground">
                        Gross sales sum amountCents; commission sums commissionCents; seller
                        earnings sum sellerShareCents.
                      </dd>
                    </div>
                    <div className="rounded-lg bg-muted-surface/50 p-3">
                      <dt className="font-semibold text-ink">Excluded from paid revenue</dt>
                      <dd className="mt-1.5 flex flex-wrap gap-1.5">
                        {["pending", "failed", "cancelled", "expired"].map((status) => (
                          <span
                            key={status}
                            className="inline-flex items-center rounded-full bg-muted-surface px-2.5 py-0.5 text-xs font-medium text-muted-foreground"
                          >
                            {statusLabel(status)}
                          </span>
                        ))}
                      </dd>
                      <dd className="mt-2 text-xs leading-relaxed text-muted-foreground">
                        These orders still appear in order counts and status distribution, but never
                        inflate sales, commission, or seller earnings.
                      </dd>
                    </div>
                  </dl>
                </AnalyticsPanel>
              </div>
            </>
          ) : null}
        </section>
      </div>
    </div>
  );
}
