import { apiFetch } from "@/lib/session";

/**
 * Phase 11 analytics API client.
 *
 * Every endpoint is private and strictly scoped by the server to the signed-in
 * account. This module validates response payloads before the UI renders them,
 * so malformed or partial responses surface a retryable error instead of fake
 * metrics. CSV exports reuse the same bearer-authenticated request path.
 */

export type AnalyticsInterval = "day" | "week" | "month";
export type AnalyticsScope = "admin" | "seller" | "buyer";

export type AnalyticsDateRange = {
  from: string | null;
  to: string | null;
};

export type AnalyticsFilterState = {
  from: string;
  to: string;
  interval: AnalyticsInterval;
};

export type StatusCount = {
  status: string;
  count: number;
};

export type MoneySummary = {
  currency: string;
  grossSalesCents: number;
  platformCommissionCents: number;
  sellerEarningsCents: number;
  paidOrders: number;
  averageOrderValueCents: number;
};

export type SalesSeriesPoint = {
  bucket: string;
  grossSalesCents: number;
  platformCommissionCents: number;
  sellerEarningsCents: number;
  paidOrders: number;
};

export type OrderProductSummary = {
  id: string;
  title: string;
  slug: string | null;
};

export type AdminOrderDto = {
  id: string;
  status: string;
  amountCents: number;
  commissionCents: number;
  sellerShareCents: number;
  createdAt: string;
  product: OrderProductSummary | null;
};

export type PaginatedOrders<TOrder> = {
  items: TOrder[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

export type AdminOverviewData = {
  generatedAt: string;
  range: AnalyticsDateRange;
  users: {
    total: number;
    buyers: number;
    sellers: number;
    admins: number;
    active: number;
    blocked: number;
  };
  products: {
    total: number;
    approved: number;
    pending: number;
    rejected: number;
    draft: number;
    statusDistribution: StatusCount[];
  };
  orders: {
    total: number;
    paid: number;
    pending: number;
    failed: number;
    cancelled: number;
    expired: number;
    statusDistribution: StatusCount[];
  };
  financials: MoneySummary;
  recentOrders: AdminOrderDto[];
};

export type AdminSalesData = {
  generatedAt: string;
  range: AnalyticsDateRange;
  interval: AnalyticsInterval;
  summary: MoneySummary;
  series: SalesSeriesPoint[];
  orders: PaginatedOrders<AdminOrderDto>;
  statusDistribution: StatusCount[];
};

export type CategoryPerformance = {
  categoryId: string | null;
  name: string;
  slug: string | null;
  paidOrders: number;
  grossSalesCents: number;
  platformCommissionCents: number;
  sellerEarningsCents: number;
};

export type CategoryRef = {
  id: string;
  name: string;
  slug: string;
};

export type AdminProductPerformance = {
  productId: string;
  title: string;
  slug: string | null;
  status: string | null;
  category: CategoryRef | null;
  paidOrders: number;
  grossSalesCents: number;
  platformCommissionCents: number;
  sellerEarningsCents: number;
};

export type AdminProductsData = {
  generatedAt: string;
  range: AnalyticsDateRange;
  products: AdminProductPerformance[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  categories: CategoryPerformance[];
};

export type SellerOverviewData = {
  generatedAt: string;
  range: AnalyticsDateRange;
  products: {
    total: number;
    approved: number;
    pending: number;
    rejected: number;
    draft: number;
    statusDistribution: StatusCount[];
  };
  orders: {
    total: number;
    paid: number;
    pending: number;
    failed: number;
    cancelled: number;
    expired: number;
    statusDistribution: StatusCount[];
    fulfillment: {
      paid: number;
      shipped: number;
      out_for_delivery: number;
      delivered: number;
    };
  };
  financials: MoneySummary;
  recentOrders: AdminOrderDto[];
};

export type SellerSalesData = {
  generatedAt: string;
  range: AnalyticsDateRange;
  interval: AnalyticsInterval;
  summary: MoneySummary;
  series: SalesSeriesPoint[];
  orders: PaginatedOrders<AdminOrderDto>;
  statusDistribution: StatusCount[];
};

export type SellerProductPerformance = {
  productId: string;
  title: string;
  slug: string | null;
  status: string | null;
  priceCents: number;
  category: CategoryRef | null;
  paidOrders: number;
  grossSalesCents: number;
  platformCommissionCents: number;
  sellerEarningsCents: number;
};

export type SellerProductsData = {
  generatedAt: string;
  range: AnalyticsDateRange;
  statusSummary: {
    total: number;
    approved: number;
    pending: number;
    rejected: number;
    draft: number;
  };
  products: SellerProductPerformance[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  categories: CategoryPerformance[];
};

export type BuyerSummary = {
  currency: string;
  totalOrders: number;
  successfulPurchases: number;
  totalSpendingCents: number;
  averageOrderValueCents: number;
  pendingOrders: number;
  failedOrders: number;
  cancelledOrders: number;
  expiredOrders: number;
};

export type BuyerSpendingPoint = {
  bucket: string;
  spendingCents: number;
  paidOrders: number;
};

export type BuyerCategory = {
  categoryId: string | null;
  name: string;
  slug: string | null;
  paidOrders: number;
  spendingCents: number;
};

export type BuyerWishlistItem = {
  productId: string;
  title: string;
  slug: string | null;
  priceCents: number;
  status: string | null;
  categoryName: string | null;
  addedAt: string;
};

export type BuyerOrderDto = {
  id: string;
  status: string;
  amountCents: number;
  createdAt: string;
  product: OrderProductSummary | null;
};

export type BuyerOverviewData = {
  generatedAt: string;
  range: AnalyticsDateRange;
  interval: AnalyticsInterval;
  summary: BuyerSummary;
  statusDistribution: StatusCount[];
  spendingSeries: BuyerSpendingPoint[];
  categories: BuyerCategory[];
  wishlist: {
    total: number;
    recent: BuyerWishlistItem[];
  };
  recentOrders: BuyerOrderDto[];
};

export class AnalyticsRequestError extends Error {
  readonly status: number | null;
  readonly code: string | null;

  constructor(message: string, options: { status?: number | null; code?: string | null } = {}) {
    super(message);
    this.name = "AnalyticsRequestError";
    this.status = options.status ?? null;
    this.code = options.code ?? null;
  }
}

export function getAnalyticsErrorMessage(error: unknown): string {
  if (error instanceof AnalyticsRequestError && error.message) return error.message;
  return "Could not load analytics right now. Please try again.";
}

/* -------------------------------------------------------------------------- */
/* Date helpers (UTC calendar dates to match the server)                      */
/* -------------------------------------------------------------------------- */

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;
export const MAX_ANALYTICS_RANGE_DAYS = 1095;

export function isValidAnalyticsDateKey(value: string): boolean {
  if (!DATE_KEY_PATTERN.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function toUtcDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addUtcDays(dateKey: string, days: number): string {
  const base = Date.parse(`${dateKey}T00:00:00.000Z`);
  return toUtcDateKey(new Date(base + days * DAY_MS));
}

/** Returns a user-facing validation message, or null when the range is valid. */
export function validateAnalyticsDateRange(from: string, to: string): string | null {
  const start = from.trim();
  const end = to.trim();
  if (!start && !end) return null;
  if (!start || !end) return "Choose both a start date and an end date.";
  if (!isValidAnalyticsDateKey(start) || !isValidAnalyticsDateKey(end)) {
    return "Use a real calendar date in YYYY-MM-DD format.";
  }
  const startMs = Date.parse(`${start}T00:00:00.000Z`);
  const endMs = Date.parse(`${end}T00:00:00.000Z`);
  if (startMs > endMs) return "Start date must be on or before end date.";
  const inclusiveDays = Math.floor((endMs - startMs) / DAY_MS) + 1;
  if (inclusiveDays > MAX_ANALYTICS_RANGE_DAYS) {
    return `Date range cannot exceed ${MAX_ANALYTICS_RANGE_DAYS.toLocaleString("en-US")} days.`;
  }
  return null;
}

export type AnalyticsRangePreset = "last-7" | "last-30" | "last-12-months" | "all-time";

export function getPresetRange(
  preset: AnalyticsRangePreset,
  now: Date = new Date(),
): { from: string; to: string } {
  const today = toUtcDateKey(now);
  switch (preset) {
    case "last-7":
      return { from: addUtcDays(today, -6), to: today };
    case "last-30":
      return { from: addUtcDays(today, -29), to: today };
    case "last-12-months":
      return { from: addUtcDays(today, -364), to: today };
    case "all-time":
    default:
      return { from: "", to: "" };
  }
}

/* -------------------------------------------------------------------------- */
/* Parsing helpers                                                            */
/* -------------------------------------------------------------------------- */

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function malformed(): never {
  throw new AnalyticsRequestError(
    "Received an unexpected analytics response. Please try again.",
    { code: "MALFORMED_RESPONSE" },
  );
}

function asRecord(value: unknown): UnknownRecord {
  if (!isRecord(value)) malformed();
  return value;
}

function asString(value: unknown): string {
  if (typeof value !== "string") malformed();
  return value;
}

function asNullableString(value: unknown): string | null {
  if (value === null) return null;
  if (typeof value !== "string") malformed();
  return value;
}

function asCount(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value) || !Number.isInteger(value) || value < 0) {
    malformed();
  }
  return value;
}

function asArray(value: unknown): unknown[] {
  if (!Array.isArray(value)) malformed();
  return value;
}

function parseRange(value: unknown): AnalyticsDateRange {
  const record = asRecord(value);
  return {
    from: asNullableString(record.from),
    to: asNullableString(record.to),
  };
}

function parseInterval(value: unknown): AnalyticsInterval {
  if (value === "day" || value === "week" || value === "month") return value;
  malformed();
}

function parseStatusCounts(value: unknown): StatusCount[] {
  return asArray(value).map((entry) => {
    const record = asRecord(entry);
    return { status: asString(record.status), count: asCount(record.count) };
  });
}

function parseMoneySummary(value: unknown): MoneySummary {
  const record = asRecord(value);
  return {
    currency: asString(record.currency),
    grossSalesCents: asCount(record.grossSalesCents),
    platformCommissionCents: asCount(record.platformCommissionCents),
    sellerEarningsCents: asCount(record.sellerEarningsCents),
    paidOrders: asCount(record.paidOrders),
    averageOrderValueCents: asCount(record.averageOrderValueCents),
  };
}

function parseSalesSeries(value: unknown): SalesSeriesPoint[] {
  return asArray(value).map((entry) => {
    const record = asRecord(entry);
    return {
      bucket: asString(record.bucket),
      grossSalesCents: asCount(record.grossSalesCents),
      platformCommissionCents: asCount(record.platformCommissionCents),
      sellerEarningsCents: asCount(record.sellerEarningsCents),
      paidOrders: asCount(record.paidOrders),
    };
  });
}

function parseOrderProduct(value: unknown): OrderProductSummary | null {
  if (value === null) return null;
  const record = asRecord(value);
  return {
    id: asString(record.id),
    title: asString(record.title),
    slug: asNullableString(record.slug),
  };
}

function parseAdminOrder(value: unknown): AdminOrderDto {
  const record = asRecord(value);
  return {
    id: asString(record.id),
    status: asString(record.status),
    amountCents: asCount(record.amountCents),
    commissionCents: asCount(record.commissionCents),
    sellerShareCents: asCount(record.sellerShareCents),
    createdAt: asString(record.createdAt),
    product: parseOrderProduct(record.product),
  };
}

function parseAdminOrdersPage(value: unknown): PaginatedOrders<AdminOrderDto> {
  const record = asRecord(value);
  return {
    items: asArray(record.items).map(parseAdminOrder),
    total: asCount(record.total),
    page: asCount(record.page) || 1,
    limit: asCount(record.limit),
    totalPages: asCount(record.totalPages),
  };
}

function parseCategoryRef(value: unknown): CategoryRef | null {
  if (value === null) return null;
  const record = asRecord(value);
  return {
    id: asString(record.id),
    name: asString(record.name),
    slug: asString(record.slug),
  };
}

function parseCategoryPerformance(value: unknown): CategoryPerformance {
  const record = asRecord(value);
  return {
    categoryId: asNullableString(record.categoryId),
    name: asString(record.name),
    slug: asNullableString(record.slug),
    paidOrders: asCount(record.paidOrders),
    grossSalesCents: asCount(record.grossSalesCents),
    platformCommissionCents: asCount(record.platformCommissionCents),
    sellerEarningsCents: asCount(record.sellerEarningsCents),
  };
}

function parseAdminProduct(value: unknown): AdminProductPerformance {
  const record = asRecord(value);
  return {
    productId: asString(record.productId),
    title: asString(record.title),
    slug: asNullableString(record.slug),
    status: asNullableString(record.status),
    category: parseCategoryRef(record.category),
    paidOrders: asCount(record.paidOrders),
    grossSalesCents: asCount(record.grossSalesCents),
    platformCommissionCents: asCount(record.platformCommissionCents),
    sellerEarningsCents: asCount(record.sellerEarningsCents),
  };
}

function parseSellerProduct(value: unknown): SellerProductPerformance {
  const record = asRecord(value);
  return {
    productId: asString(record.productId),
    title: asString(record.title),
    slug: asNullableString(record.slug),
    status: asNullableString(record.status),
    priceCents: asCount(record.priceCents),
    category: parseCategoryRef(record.category),
    paidOrders: asCount(record.paidOrders),
    grossSalesCents: asCount(record.grossSalesCents),
    platformCommissionCents: asCount(record.platformCommissionCents),
    sellerEarningsCents: asCount(record.sellerEarningsCents),
  };
}

function parsePaginatedAdminProducts(value: UnknownRecord) {
  const products = asArray(value.products).map(parseAdminProduct);
  const categories = asArray(value.categories).map(parseCategoryPerformance);
  return {
    products,
    categories,
    total: asCount(value.total),
    page: asCount(value.page) || 1,
    limit: asCount(value.limit),
    totalPages: asCount(value.totalPages),
  };
}

function parsePaginatedSellerProducts(value: UnknownRecord) {
  const products = asArray(value.products).map(parseSellerProduct);
  const categories = asArray(value.categories).map(parseCategoryPerformance);
  return {
    products,
    categories,
    total: asCount(value.total),
    page: asCount(value.page) || 1,
    limit: asCount(value.limit),
    totalPages: asCount(value.totalPages),
  };
}

/* -------------------------------------------------------------------------- */
/* Resource parsers                                                           */
/* -------------------------------------------------------------------------- */

function parseAdminOverview(payload: unknown): AdminOverviewData {
  const record = asRecord(payload);
  const users = asRecord(record.users);
  const products = asRecord(record.products);
  const orders = asRecord(record.orders);
  return {
    generatedAt: asString(record.generatedAt),
    range: parseRange(record.range),
    users: {
      total: asCount(users.total),
      buyers: asCount(users.buyers),
      sellers: asCount(users.sellers),
      admins: asCount(users.admins),
      active: asCount(users.active),
      blocked: asCount(users.blocked),
    },
    products: {
      total: asCount(products.total),
      approved: asCount(products.approved),
      pending: asCount(products.pending),
      rejected: asCount(products.rejected),
      draft: asCount(products.draft),
      statusDistribution: parseStatusCounts(products.statusDistribution),
    },
    orders: {
      total: asCount(orders.total),
      paid: asCount(orders.paid),
      pending: asCount(orders.pending),
      failed: asCount(orders.failed),
      cancelled: asCount(orders.cancelled),
      expired: asCount(orders.expired),
      statusDistribution: parseStatusCounts(orders.statusDistribution),
    },
    financials: parseMoneySummary(record.financials),
    recentOrders: asArray(record.recentOrders).map(parseAdminOrder),
  };
}

function parseAdminSales(payload: unknown): AdminSalesData {
  const record = asRecord(payload);
  return {
    generatedAt: asString(record.generatedAt),
    range: parseRange(record.range),
    interval: parseInterval(record.interval),
    summary: parseMoneySummary(record.summary),
    series: parseSalesSeries(record.series),
    orders: parseAdminOrdersPage(record.orders),
    statusDistribution: parseStatusCounts(record.statusDistribution),
  };
}

function parseAdminProducts(payload: unknown): AdminProductsData {
  const record = asRecord(payload);
  return {
    generatedAt: asString(record.generatedAt),
    range: parseRange(record.range),
    ...parsePaginatedAdminProducts(record),
  };
}

function parseSellerOverview(payload: unknown): SellerOverviewData {
  const record = asRecord(payload);
  const products = asRecord(record.products);
  const orders = asRecord(record.orders);
  const fulfillment = asRecord(orders.fulfillment);
  return {
    generatedAt: asString(record.generatedAt),
    range: parseRange(record.range),
    products: {
      total: asCount(products.total),
      approved: asCount(products.approved),
      pending: asCount(products.pending),
      rejected: asCount(products.rejected),
      draft: asCount(products.draft),
      statusDistribution: parseStatusCounts(products.statusDistribution),
    },
    orders: {
      total: asCount(orders.total),
      paid: asCount(orders.paid),
      pending: asCount(orders.pending),
      failed: asCount(orders.failed),
      cancelled: asCount(orders.cancelled),
      expired: asCount(orders.expired),
      statusDistribution: parseStatusCounts(orders.statusDistribution),
      fulfillment: {
        paid: asCount(fulfillment.paid),
        shipped: asCount(fulfillment.shipped),
        out_for_delivery: asCount(fulfillment.out_for_delivery),
        delivered: asCount(fulfillment.delivered),
      },
    },
    financials: parseMoneySummary(record.financials),
    recentOrders: asArray(record.recentOrders).map(parseAdminOrder),
  };
}

function parseSellerSales(payload: unknown): SellerSalesData {
  const record = asRecord(payload);
  return {
    generatedAt: asString(record.generatedAt),
    range: parseRange(record.range),
    interval: parseInterval(record.interval),
    summary: parseMoneySummary(record.summary),
    series: parseSalesSeries(record.series),
    orders: parseAdminOrdersPage(record.orders),
    statusDistribution: parseStatusCounts(record.statusDistribution),
  };
}

function parseSellerProducts(payload: unknown): SellerProductsData {
  const record = asRecord(payload);
  const statusSummary = asRecord(record.statusSummary);
  return {
    generatedAt: asString(record.generatedAt),
    range: parseRange(record.range),
    statusSummary: {
      total: asCount(statusSummary.total),
      approved: asCount(statusSummary.approved),
      pending: asCount(statusSummary.pending),
      rejected: asCount(statusSummary.rejected),
      draft: asCount(statusSummary.draft),
    },
    ...parsePaginatedSellerProducts(record),
  };
}

function parseBuyerSummary(value: unknown): BuyerSummary {
  const record = asRecord(value);
  return {
    currency: asString(record.currency),
    totalOrders: asCount(record.totalOrders),
    successfulPurchases: asCount(record.successfulPurchases),
    totalSpendingCents: asCount(record.totalSpendingCents),
    averageOrderValueCents: asCount(record.averageOrderValueCents),
    pendingOrders: asCount(record.pendingOrders),
    failedOrders: asCount(record.failedOrders),
    cancelledOrders: asCount(record.cancelledOrders),
    expiredOrders: asCount(record.expiredOrders),
  };
}

function parseBuyerOverview(payload: unknown): BuyerOverviewData {
  const record = asRecord(payload);
  const wishlist = asRecord(record.wishlist);
  return {
    generatedAt: asString(record.generatedAt),
    range: parseRange(record.range),
    interval: parseInterval(record.interval),
    summary: parseBuyerSummary(record.summary),
    statusDistribution: parseStatusCounts(record.statusDistribution),
    spendingSeries: asArray(record.spendingSeries).map((entry) => {
      const point = asRecord(entry);
      return {
        bucket: asString(point.bucket),
        spendingCents: asCount(point.spendingCents),
        paidOrders: asCount(point.paidOrders),
      };
    }),
    categories: asArray(record.categories).map((entry) => {
      const category = asRecord(entry);
      return {
        categoryId: asNullableString(category.categoryId),
        name: asString(category.name),
        slug: asNullableString(category.slug),
        paidOrders: asCount(category.paidOrders),
        spendingCents: asCount(category.spendingCents),
      };
    }),
    wishlist: {
      total: asCount(wishlist.total),
      recent: asArray(wishlist.recent).map((entry) => {
        const item = asRecord(entry);
        return {
          productId: asString(item.productId),
          title: asString(item.title),
          slug: asNullableString(item.slug),
          priceCents: asCount(item.priceCents),
          status: asNullableString(item.status),
          categoryName: asNullableString(item.categoryName),
          addedAt: asString(item.addedAt),
        };
      }),
    },
    recentOrders: asArray(record.recentOrders).map((entry) => {
      const order = asRecord(entry);
      return {
        id: asString(order.id),
        status: asString(order.status),
        amountCents: asCount(order.amountCents),
        createdAt: asString(order.createdAt),
        product: parseOrderProduct(order.product),
      };
    }),
  };
}

/* -------------------------------------------------------------------------- */
/* Query building and transport                                               */
/* -------------------------------------------------------------------------- */

type QueryValue = string | number | undefined | null;

export function buildAnalyticsQuery(params: Record<string, QueryValue>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    const text = String(value).trim();
    if (!text) continue;
    search.set(key, text);
  }
  return search.toString();
}

function errorFromResponse(response: Response, payload: unknown): AnalyticsRequestError {
  const code = isRecord(payload) && typeof payload.code === "string" ? payload.code : null;
  const serverMessage =
    isRecord(payload) && typeof payload.error === "string"
      ? payload.error.trim().slice(0, 220)
      : "";

  if (response.status === 401) {
    return new AnalyticsRequestError(
      "Your session has expired. Sign in again to view analytics.",
      { status: response.status, code },
    );
  }
  if (response.status === 403) {
    return new AnalyticsRequestError(
      "Analytics are not available for this account.",
      { status: response.status, code },
    );
  }
  if (response.status === 429) {
    return new AnalyticsRequestError(
      "Too many analytics requests. Please wait a moment and try again.",
      { status: response.status, code },
    );
  }
  if (response.status >= 500) {
    return new AnalyticsRequestError(
      "Analytics are temporarily unavailable. Please try again.",
      { status: response.status, code },
    );
  }
  return new AnalyticsRequestError(
    serverMessage || "Could not load analytics right now. Please try again.",
    { status: response.status, code },
  );
}

function networkError(): AnalyticsRequestError {
  return new AnalyticsRequestError(
    "Could not reach the analytics service. Check your connection and try again.",
    { code: "NETWORK_ERROR" },
  );
}

async function requestJson<T>(
  path: string,
  parser: (payload: unknown) => T,
): Promise<T> {
  let response: Response;
  try {
    response = await apiFetch(path, { cache: "no-store" });
  } catch {
    throw networkError();
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) throw errorFromResponse(response, payload);
  return parser(payload);
}

export type RangeQuery = {
  from?: string;
  to?: string;
};

export type SalesQuery = RangeQuery & {
  interval?: AnalyticsInterval;
  page?: number;
  limit?: number;
};

export type ProductsQuery = RangeQuery & {
  page?: number;
  limit?: number;
};

export type BuyerQuery = RangeQuery & {
  interval?: AnalyticsInterval;
};

export async function fetchAdminOverview(query: RangeQuery = {}): Promise<AdminOverviewData> {
  const qs = buildAnalyticsQuery({ from: query.from, to: query.to });
  return requestJson(`/api/admin/analytics/overview${qs ? `?${qs}` : ""}`, parseAdminOverview);
}

export async function fetchAdminSales(query: SalesQuery = {}): Promise<AdminSalesData> {
  const qs = buildAnalyticsQuery({
    from: query.from,
    to: query.to,
    interval: query.interval,
    page: query.page,
    limit: query.limit,
  });
  return requestJson(`/api/admin/analytics/sales${qs ? `?${qs}` : ""}`, parseAdminSales);
}

export async function fetchAdminProducts(query: ProductsQuery = {}): Promise<AdminProductsData> {
  const qs = buildAnalyticsQuery({
    from: query.from,
    to: query.to,
    page: query.page,
    limit: query.limit,
  });
  return requestJson(`/api/admin/analytics/products${qs ? `?${qs}` : ""}`, parseAdminProducts);
}

export async function fetchSellerOverview(query: RangeQuery = {}): Promise<SellerOverviewData> {
  const qs = buildAnalyticsQuery({ from: query.from, to: query.to });
  return requestJson(`/api/seller/analytics/overview${qs ? `?${qs}` : ""}`, parseSellerOverview);
}

export async function fetchSellerSales(query: SalesQuery = {}): Promise<SellerSalesData> {
  const qs = buildAnalyticsQuery({
    from: query.from,
    to: query.to,
    interval: query.interval,
    page: query.page,
    limit: query.limit,
  });
  return requestJson(`/api/seller/analytics/sales${qs ? `?${qs}` : ""}`, parseSellerSales);
}

export async function fetchSellerProducts(query: ProductsQuery = {}): Promise<SellerProductsData> {
  const qs = buildAnalyticsQuery({
    from: query.from,
    to: query.to,
    page: query.page,
    limit: query.limit,
  });
  return requestJson(`/api/seller/analytics/products${qs ? `?${qs}` : ""}`, parseSellerProducts);
}

export async function fetchBuyerOverview(query: BuyerQuery = {}): Promise<BuyerOverviewData> {
  const qs = buildAnalyticsQuery({
    from: query.from,
    to: query.to,
    interval: query.interval,
  });
  return requestJson(`/api/buyer/analytics/overview${qs ? `?${qs}` : ""}`, parseBuyerOverview);
}

export type AdminExportDataset = "sales" | "orders" | "products" | "categories";
export type SellerExportDataset = "sales" | "orders" | "products";
export type BuyerExportDataset = "orders" | "spending";

function parseExportFilename(header: string | null, fallback: string): string {
  if (!header) return fallback;
  const match = /filename\*?=(?:UTF-8''|")?([^";\r\n]+)/i.exec(header);
  if (!match?.[1]) return fallback;
  const visible = Array.from(match[1]).filter((char) => char >= " ").join("");
  const cleaned = visible
    .replace(/["\\/:*?<>|]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
  if (!cleaned) return fallback;
  return cleaned.toLowerCase().endsWith(".csv") ? cleaned : `${cleaned}.csv`;
}

/**
 * Downloads a server-generated CSV using the authenticated session. The file
 * is produced by the API with formula-injection protection; the browser helper
 * only saves the received blob. Returns the suggested filename.
 */
export async function exportAnalyticsCsv(options: {
  scope: AnalyticsScope;
  dataset: AdminExportDataset | SellerExportDataset | BuyerExportDataset;
  from?: string | undefined;
  to?: string | undefined;
  interval?: AnalyticsInterval | undefined;
}): Promise<{ filename: string }> {
  const qs = buildAnalyticsQuery({
    dataset: options.dataset,
    from: options.from,
    to: options.to,
    interval: options.dataset === "orders" || options.dataset === "products" ? undefined : options.interval,
  });
  const path = `/api/${options.scope}/analytics/export${qs ? `?${qs}` : ""}`;

  let response: Response;
  try {
    response = await apiFetch(path, {
      cache: "no-store",
      headers: { Accept: "text/csv, application/json" },
    });
  } catch {
    throw networkError();
  }

  if (!response.ok) {
    let payload: unknown = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    throw errorFromResponse(response, payload);
  }

  const filename = parseExportFilename(
    response.headers.get("content-disposition"),
    `pixelmart-${options.scope}-${options.dataset}.csv`,
  );
  const blob = await response.blob();
  if (typeof document !== "undefined" && typeof URL !== "undefined") {
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = filename;
    anchor.rel = "noopener";
    anchor.style.display = "none";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 5000);
  }

  return { filename };
}
