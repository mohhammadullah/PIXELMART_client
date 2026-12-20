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
  Wallet,
} from "lucide-react";

import { AnalyticsFilterBar, ExportCsvButton } from "@/components/analytics/analytics-controls";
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
} from "@/components/analytics/analytics-ui";
import { useAnalyticsResource } from "@/components/analytics/use-analytics-resource";
import { useSession } from "@/components/auth/session-provider";
import { Button } from "@/components/ui/button";
import {
  type AnalyticsFilterState,
  fetchSellerOverview,
  fetchSellerProducts,
  fetchSellerSales,
} from "@/lib/analytics";

const DEFAULT_FILTERS: AnalyticsFilterState = { from: "", to: "", interval: "month" };
const ORDERS_PAGE_SIZE = 10;
const PRODUCTS_PAGE_SIZE = 10;

const SALES_SERIES = [
  { key: "grossSalesCents", label: "Gross sales", color: "var(--violet)" },
  { key: "sellerEarningsCents", label: "Your earnings", color: "var(--mint)" },
  { key: "platformCommissionCents", label: "Platform commission", color: "var(--amber)" },
];

export default function SellerAnalyticsPage() {
  const { user, loading } = useSession();
  const router = useRouter();

  const [draft, setDraft] = useState<AnalyticsFilterState>(DEFAULT_FILTERS);
  const [applied, setApplied] = useState<AnalyticsFilterState>(DEFAULT_FILTERS);
  const [salesPage, setSalesPage] = useState(1);
  const [productsPage, setProductsPage] = useState(1);

  const isAuthorized = Boolean(
    user && user.role === "seller" && user.status !== "blocked",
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
    if (user.role === "buyer") {
      router.replace("/seller/apply");
      return;
    }
    if (user.role === "admin") {
      router.replace("/admin/applications");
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
    () => fetchSellerOverview({ from: applied.from, to: applied.to }),
    [applied.from, applied.to],
  );
  const loadSales = useCallback(
    () =>
      fetchSellerSales({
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
      fetchSellerProducts({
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

  if (loading || !user || user.role !== "seller" || user.status === "blocked") {
    return <PageLoadingSkeleton label="Checking seller analytics access" />;
  }

  const data = overview.data;
  const salesData = sales.data;
  const productsData = products.data;
  const busy = overview.loading || sales.loading || products.loading;

  const fulfillmentCounts = data
    ? [
        { status: "paid", count: data.orders.fulfillment.paid },
        { status: "shipped", count: data.orders.fulfillment.shipped },
        { status: "out_for_delivery", count: data.orders.fulfillment.out_for_delivery },
        { status: "delivered", count: data.orders.fulfillment.delivered },
      ]
    : [];
  const fulfillmentTotal = fulfillmentCounts.reduce((sum, row) => sum + row.count, 0);

  return (
    <div className="page-shell py-16">
      <div className="space-y-6">
        <PageIntro
          eyebrow="Seller analytics"
          title="Store performance"
          description="Private analytics for your own store, derived from orders that contain your products and scoped to your signed-in account. Revenue only counts paid-like orders (paid, shipped, out for delivery, delivered) with the existing 10% platform commission and 90% seller share."
          actions={
            <Button asChild size="sm">
              <Link href="/seller/products/new">New product</Link>
            </Button>
          }
          backHref="/seller"
          backLabel="Seller workspace"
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
        <section aria-label="Store overview" className="space-y-6">
          {overview.error ? (
            <AnalyticsErrorState
              title="Could not load store overview"
              message={overview.error}
              onRetry={overview.retry}
            />
          ) : overview.loading && !data ? (
            <AnalyticsLoadingSkeleton label="Loading store overview" />
          ) : data ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <p>
                  Snapshot generated {formatDateTime(data.generatedAt)}. Product catalog counts are
                  lifetime totals; orders and financials respect the selected range.
                </p>
                <p>{formatRangeLabel(data.range)}</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <MetricCard
                  label="Gross sales"
                  value={formatCurrencyCents(
                    data.financials.grossSalesCents,
                    data.financials.currency,
                  )}
                  icon={<DollarSign className="size-4" aria-hidden="true" />}
                  tone="violet"
                  hint={`${formatInteger(data.financials.paidOrders)} paid-like orders containing your products`}
                />
                <MetricCard
                  label="Your earnings (90%)"
                  value={formatCurrencyCents(
                    data.financials.sellerEarningsCents,
                    data.financials.currency,
                  )}
                  icon={<Wallet className="size-4" aria-hidden="true" />}
                  tone="mint"
                  hint="Sum of persisted sellerShareCents on your paid-like orders."
                />
                <MetricCard
                  label="Platform commission (10%)"
                  value={formatCurrencyCents(
                    data.financials.platformCommissionCents,
                    data.financials.currency,
                  )}
                  icon={<Percent className="size-4" aria-hidden="true" />}
                  tone="amber"
                  hint="Sum of persisted commissionCents deducted by the platform."
                />
                <MetricCard
                  label="Paid-like orders"
                  value={formatInteger(data.financials.paidOrders)}
                  icon={<Receipt className="size-4" aria-hidden="true" />}
                  tone="mint"
                  hint="Paid, shipped, out for delivery, or delivered statuses."
                />
                <MetricCard
                  label="Orders with your products"
                  value={formatInteger(data.orders.total)}
                  icon={<ShoppingCart className="size-4" aria-hidden="true" />}
                  hint={`${formatInteger(data.orders.paid)} paid-like · ${formatInteger(data.orders.pending)} pending · ${formatInteger(data.orders.failed)} failed · ${formatInteger(data.orders.cancelled)} cancelled · ${formatInteger(data.orders.expired)} expired`}
                />
                <MetricCard
                  label="Average order value"
                  value={formatCurrencyCents(
                    data.financials.averageOrderValueCents,
                    data.financials.currency,
                  )}
                  hint="Gross sales divided by paid-like orders."
                />
                <MetricCard
                  label="Catalog products"
                  value={formatInteger(data.products.total)}
                  icon={<Package className="size-4" aria-hidden="true" />}
                  hint={`${formatInteger(data.products.approved)} approved · ${formatInteger(data.products.pending)} pending · ${formatInteger(data.products.draft)} draft · ${formatInteger(data.products.rejected)} rejected`}
                />
                <MetricCard
                  label="Paid, awaiting shipment"
                  value={formatInteger(data.orders.fulfillment.paid)}
                  icon={<TrendingUp className="size-4" aria-hidden="true" />}
                  tone="amber"
                  hint="Paid orders not yet marked shipped."
                />
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <AnalyticsPanel
                  title="Fulfillment pipeline"
                  description={`Paid-like orders with your products by stage (${formatInteger(fulfillmentTotal)} total).`}
                >
                  <StatusBreakdown
                    counts={fulfillmentCounts}
                    total={fulfillmentTotal}
                    emptyLabel="No paid-like orders in this range yet."
                    showWhenEmpty
                  />
                </AnalyticsPanel>
                <AnalyticsPanel
                  title="Order lifecycle mix"
                  description={`All orders containing your products (${formatInteger(data.orders.total)} total).`}
                >
                  <StatusBreakdown
                    counts={data.orders.statusDistribution}
                    total={data.orders.total}
                    emptyLabel="No orders with your products in this range yet."
                    showWhenEmpty
                  />
                </AnalyticsPanel>
              </div>

              <AnalyticsPanel
                title="Recent orders"
                description="Five most recent orders containing your products in the selected range."
              >
                {data.recentOrders.length === 0 ? (
                  <EmptyState
                    title="No recent orders"
                    description="Orders containing your products appear here once buyers check out in the selected range."
                    action={
                      <Button type="button" variant="outline" size="sm" onClick={resetToAllTime}>
                        Show all time
                      </Button>
                    }
                  />
                ) : (
                  <div
                    role="region"
                    aria-label="Recent seller orders table"
                    tabIndex={0}
                    className="overflow-x-auto"
                  >
                    <table className="w-full min-w-[700px] border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-line text-left text-xs font-semibold text-muted-foreground">
                          <th scope="col" className="pb-3 pr-4">Order</th>
                          <th scope="col" className="pb-3 pr-4">Product</th>
                          <th scope="col" className="pb-3 pr-4">Status</th>
                          <th scope="col" className="pb-3 pr-4 text-right">Order amount</th>
                          <th scope="col" className="pb-3 pr-4 text-right">Commission</th>
                          <th scope="col" className="pb-3 text-right">Your earnings</th>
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
        <section aria-label="Store sales and revenue" className="space-y-6">
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink">Sales &amp; revenue</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Revenue earned through your products over time, excluding pending, failed, cancelled,
              and expired orders from all paid totals.
            </p>
          </div>

          {sales.error ? (
            <AnalyticsErrorState
              title="Could not load store sales"
              message={sales.error}
              onRetry={sales.retry}
            />
          ) : sales.loading && !salesData ? (
            <AnalyticsLoadingSkeleton label="Loading store sales" />
          ) : salesData ? (
            <>
              <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
                <TrendChartPanel
                  title="Revenue trend"
                  description={`${intervalLabel(salesData.interval)} totals for your paid-like orders · ${formatRangeLabel(salesData.range)}`}
                  interval={salesData.interval}
                  points={buildSalesTrendPoints(salesData.series, salesData.interval)}
                  series={SALES_SERIES}
                  emptyTitle="No paid sales in this range"
                  emptyDescription="Revenue appears once orders containing your products reach paid, shipped, out for delivery, or delivered."
                  action={
                    <ExportCsvButton
                      scope="seller"
                      dataset="sales"
                      from={applied.from}
                      to={applied.to}
                      interval={applied.interval}
                      label="Export sales CSV"
                    />
                  }
                  footnote={`Totals in this range: ${formatCurrencyCents(salesData.summary.grossSalesCents)} gross = ${formatCurrencyCents(salesData.summary.platformCommissionCents)} platform commission + ${formatCurrencyCents(salesData.summary.sellerEarningsCents)} your earnings across ${formatInteger(salesData.summary.paidOrders)} paid-like orders (${formatCurrencyCents(salesData.summary.averageOrderValueCents)} average).`}
                />
                <AnalyticsPanel
                  title="Order status mix"
                  description={`Orders containing your products by lifecycle status (${formatInteger(salesData.orders.total)} total).`}
                >
                  <StatusBreakdown
                    counts={salesData.statusDistribution}
                    total={salesData.orders.total}
                    emptyLabel="No orders with your products in this range yet."
                    showWhenEmpty
                  />
                </AnalyticsPanel>
              </div>

              <AnalyticsPanel
                title="Orders containing your products"
                description={`All statuses, newest first · page ${salesData.orders.page} of ${Math.max(1, salesData.orders.totalPages)}`}
                action={
                  <ExportCsvButton
                    scope="seller"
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
                    description="Try a wider date range or show all-time orders to inspect earlier sales."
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
                      aria-label="Seller orders table"
                      tabIndex={0}
                      className="overflow-x-auto"
                    >
                      <table className="w-full min-w-[760px] border-collapse text-sm">
                        <thead>
                          <tr className="border-b border-line text-left text-xs font-semibold text-muted-foreground">
                            <th scope="col" className="pb-3 pr-4">Order</th>
                            <th scope="col" className="pb-3 pr-4">Product</th>
                            <th scope="col" className="pb-3 pr-4">Status</th>
                            <th scope="col" className="pb-3 pr-4 text-right">Order amount</th>
                            <th scope="col" className="pb-3 pr-4 text-right">Platform commission</th>
                            <th scope="col" className="pb-3 text-right">Your earnings</th>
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

        {/* Product performance -------------------------------------------- */}
        <section aria-label="Product performance" className="space-y-6">
          <div>
            <h2 className="font-display text-2xl font-semibold text-ink">Product performance</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Every product in your catalog, including items with no paid orders yet, with sales
              from paid-like orders in the selected range.
            </p>
          </div>

          {products.error ? (
            <AnalyticsErrorState
              title="Could not load product performance"
              message={products.error}
              onRetry={products.retry}
            />
          ) : products.loading && !productsData ? (
            <AnalyticsLoadingSkeleton label="Loading product performance" />
          ) : productsData ? (
            <>
              <AnalyticsPanel
                title="Your products"
                description={`Sorted by gross sales, then paid orders · page ${productsData.page} of ${Math.max(1, productsData.totalPages)} · ${formatInteger(productsData.total)} products`}
                action={
                  <ExportCsvButton
                    scope="seller"
                    dataset="products"
                    from={applied.from}
                    to={applied.to}
                    label="Export products CSV"
                  />
                }
              >
                {productsData.products.length === 0 ? (
                  <EmptyState
                    title="No products yet"
                    description="Create your first product to start building your catalog and tracking sales performance."
                    action={
                      <Button asChild size="sm">
                        <Link href="/seller/products/new">New product</Link>
                      </Button>
                    }
                  />
                ) : (
                  <>
                    <div
                      role="region"
                      aria-label="Seller products table"
                      tabIndex={0}
                      className="overflow-x-auto"
                    >
                      <table className="w-full min-w-[820px] border-collapse text-sm">
                        <thead>
                          <tr className="border-b border-line text-left text-xs font-semibold text-muted-foreground">
                            <th scope="col" className="pb-3 pr-4">Product</th>
                            <th scope="col" className="pb-3 pr-4">Status</th>
                            <th scope="col" className="pb-3 pr-4 text-right">Price</th>
                            <th scope="col" className="pb-3 pr-4">Category</th>
                            <th scope="col" className="pb-3 pr-4 text-right">Paid orders</th>
                            <th scope="col" className="pb-3 pr-4 text-right">Gross sales</th>
                            <th scope="col" className="pb-3 pr-4 text-right">Commission</th>
                            <th scope="col" className="pb-3 text-right">Your earnings</th>
                          </tr>
                        </thead>
                        <tbody>
                          {productsData.products.map((product) => (
                            <tr key={product.productId} className="border-b border-line/70 last:border-b-0">
                              <td className="py-3 pr-4 align-top">
                                <p className="max-w-[200px] truncate font-medium text-ink">
                                  {product.title}
                                </p>
                                {product.slug ? (
                                  <p className="mt-0.5 max-w-[180px] truncate font-mono text-xs text-muted-foreground">
                                    {product.slug}
                                  </p>
                                ) : null}
                              </td>
                              <td className="py-3 pr-4 align-top">
                                <StatusPill status={product.status} />
                              </td>
                              <td className="py-3 pr-4 text-right align-top font-mono text-xs tabular-nums text-ink">
                                {formatCurrencyCents(product.priceCents)}
                              </td>
                              <td className="py-3 pr-4 align-top text-muted-foreground">
                                {product.category?.name ?? "Uncategorized"}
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

              <div className="grid gap-6 lg:grid-cols-2">
                <AnalyticsPanel
                  title="Category performance"
                  description="Paid-like gross sales from your orders by product category in the selected range."
                >
                  <RankedBars
                    ariaLabel="Your category performance ranked by gross sales"
                    items={productsData.categories.map((category, index) => ({
                      key: category.categoryId ?? `uncategorized-${index}`,
                      label: category.name,
                      value: category.grossSalesCents,
                      formattedValue: formatCurrencyCents(category.grossSalesCents),
                      meta: `${formatInteger(category.paidOrders)} paid orders · ${formatCurrencyCents(category.sellerEarningsCents)} your earnings`,
                      tone: "mint",
                    }))}
                    emptyTitle="No category sales in this range"
                    emptyDescription="Category performance appears once paid-like orders for your products exist in the selected range."
                    emptyAction={
                      <Button type="button" variant="outline" size="sm" onClick={resetToAllTime}>
                        Show all time
                      </Button>
                    }
                  />
                </AnalyticsPanel>

                <AnalyticsPanel
                  title="Catalog status"
                  description={`Lifetime moderation status across ${formatInteger(productsData.statusSummary.total)} products.`}
                >
                  <StatusBreakdown
                    counts={[
                      { status: "approved", count: productsData.statusSummary.approved },
                      { status: "pending", count: productsData.statusSummary.pending },
                      { status: "draft", count: productsData.statusSummary.draft },
                      { status: "rejected", count: productsData.statusSummary.rejected },
                    ]}
                    total={productsData.statusSummary.total}
                    emptyLabel="No products in your catalog yet."
                    showWhenEmpty
                  />
                </AnalyticsPanel>
              </div>
            </>
          ) : null}
        </section>
      </div>
    </div>
  );
}
