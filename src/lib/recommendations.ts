import { API_URL, type PublicProductDto } from "@/lib/products";
import { apiFetch } from "@/lib/session";

/**
 * Phase 10 recommendation API client.
 *
 * The server owns ranking, AI provider calls, and all product data. These
 * helpers only shape and transport requests: they validate response payloads
 * before the UI renders them, drop duplicate or incomplete entries, and never
 * invent reasons or product fields.
 */

export type RecommendationReasonCode =
  | "purchase-category"
  | "wishlist-category"
  | "purchase-and-wishlist-category"
  | "interest-tags"
  | "popular-sales"
  | "top-rated"
  | "new-release"
  | "catalog-pick"
  | "same-category"
  | "same-category-and-tags"
  | "similar-tags"
  | "similar-keywords"
  | "similar-price"
  | "related-category"
  | "category-pick";

export type RecommendationReason = {
  code: RecommendationReasonCode;
  text: string;
};

export type RecommendationStrategy = "ai" | "personalized" | "popular" | "similarity" | "category";

export type SignalCategory = {
  slug: string;
  name: string;
};

export type RecommendationItem = {
  product: PublicProductDto;
  reason: RecommendationReason;
};

export type RecommendationResult = {
  items: RecommendationItem[];
  personalized: boolean;
  strategy: RecommendationStrategy;
  signalCategories?: SignalCategory[];
  generatedAt: string;
};

export type SimilarRecommendationResult = {
  productId: string;
  items: RecommendationItem[];
  related: RecommendationItem[];
  personalized: false;
  strategy: RecommendationStrategy;
  generatedAt: string;
};

export type DiscoveryCategory = {
  id: string;
  name: string;
  slug: string;
  description: string;
  productCount: number;
};

export class RecommendationRequestError extends Error {
  readonly status: number | null;
  readonly code: string | null;

  constructor(message: string, options: { status?: number | null; code?: string | null } = {}) {
    super(message);
    this.name = "RecommendationRequestError";
    this.status = options.status ?? null;
    this.code = options.code ?? null;
  }
}

const MAX_ITEMS_PER_SECTION = 12;

/** Matches the server's bounded limit validation so requests never fail on range. */
export function clampRecommendationLimit(limit: number): number {
  if (!Number.isFinite(limit)) return 6;
  return Math.min(MAX_ITEMS_PER_SECTION, Math.max(1, Math.trunc(limit)));
}

export function getRecommendationErrorMessage(error: unknown): string {
  if (error instanceof RecommendationRequestError && error.message) {
    return error.message;
  }
  return "Could not load recommendations right now. Please try again.";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function malformedResponseError(): RecommendationRequestError {
  return new RecommendationRequestError(
    "Received an unexpected recommendation response. Please try again.",
    { code: "MALFORMED_RESPONSE" },
  );
}

function parseStrategy(value: unknown): RecommendationStrategy {
  if (
    value === "ai" ||
    value === "personalized" ||
    value === "popular" ||
    value === "similarity" ||
    value === "category"
  ) {
    return value;
  }
  throw malformedResponseError();
}

function parseItem(value: unknown): RecommendationItem | null {
  if (!isRecord(value) || !isRecord(value.product) || !isRecord(value.reason)) {
    return null;
  }
  const product = value.product;
  const reason = value.reason;

  if (
    typeof product.id !== "string" ||
    product.id.length === 0 ||
    typeof product.title !== "string" ||
    product.title.length === 0 ||
    typeof product.slug !== "string" ||
    product.slug.length === 0 ||
    typeof product.priceCents !== "number" ||
    !Number.isFinite(product.priceCents) ||
    product.status !== "approved" ||
    typeof reason.code !== "string" ||
    reason.code.length === 0 ||
    typeof reason.text !== "string" ||
    reason.text.trim().length === 0
  ) {
    return null;
  }

  return {
    product: product as unknown as PublicProductDto,
    reason: {
      code: reason.code as RecommendationReasonCode,
      text: reason.text.trim().slice(0, 200),
    },
  };
}

function parseItems(value: unknown): RecommendationItem[] {
  if (!Array.isArray(value)) {
    throw malformedResponseError();
  }
  const seen = new Set<string>();
  const items: RecommendationItem[] = [];
  for (const raw of value) {
    const item = parseItem(raw);
    if (!item || seen.has(item.product.id)) continue;
    seen.add(item.product.id);
    items.push(item);
  }
  return items;
}

function parseSignalCategories(value: unknown): SignalCategory[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const seen = new Set<string>();
  const categories: SignalCategory[] = [];
  for (const raw of value) {
    if (!isRecord(raw)) continue;
    if (typeof raw.slug !== "string" || typeof raw.name !== "string") continue;
    const slug = raw.slug.trim();
    const name = raw.name.trim();
    if (!slug || !name || seen.has(slug)) continue;
    seen.add(slug);
    categories.push({ slug, name });
  }
  return categories.length > 0 ? categories : undefined;
}

function parseRecommendationResult(payload: unknown): RecommendationResult {
  if (!isRecord(payload)) throw malformedResponseError();
  if (typeof payload.personalized !== "boolean" || typeof payload.generatedAt !== "string") {
    throw malformedResponseError();
  }
  const items = parseItems(payload.items);
  const strategy = parseStrategy(payload.strategy);
  const signalCategories = parseSignalCategories(payload.signalCategories);

  return {
    items,
    personalized: payload.personalized,
    strategy,
    ...(signalCategories ? { signalCategories } : {}),
    generatedAt: payload.generatedAt,
  };
}

function parseSimilarResult(payload: unknown): SimilarRecommendationResult {
  if (!isRecord(payload)) throw malformedResponseError();
  if (
    typeof payload.productId !== "string" ||
    payload.personalized !== false ||
    typeof payload.generatedAt !== "string"
  ) {
    throw malformedResponseError();
  }
  const items = parseItems(payload.items);
  const related = parseItems(payload.related);
  const strategy = parseStrategy(payload.strategy);

  return {
    productId: payload.productId,
    items,
    related,
    personalized: false,
    strategy,
    generatedAt: payload.generatedAt,
  };
}

function errorFromResponse(response: Response, payload: unknown): RecommendationRequestError {
  const code = isRecord(payload) && typeof payload.code === "string" ? payload.code : null;
  const serverMessage =
    isRecord(payload) && typeof payload.error === "string" ? payload.error.trim().slice(0, 200) : "";

  if (response.status === 429) {
    return new RecommendationRequestError(
      "Too many recommendation requests. Please wait a moment and try again.",
      { status: response.status, code: code ?? "RECOMMENDATION_RATE_LIMITED" },
    );
  }
  if (response.status === 401) {
    return new RecommendationRequestError(
      "Your session has expired. Sign in again to load your recommendations.",
      { status: response.status, code },
    );
  }
  if (response.status === 403) {
    return new RecommendationRequestError(
      "Recommendations are not available for this account right now.",
      { status: response.status, code },
    );
  }
  if (response.status >= 500) {
    return new RecommendationRequestError(
      "Recommendations are temporarily unavailable. Please try again.",
      { status: response.status, code },
    );
  }
  return new RecommendationRequestError(
    serverMessage || "Could not load recommendations right now. Please try again.",
    { status: response.status, code },
  );
}

async function requestJson(path: string, authenticated: boolean): Promise<unknown> {
  let response: Response;
  try {
    response = authenticated
      ? await apiFetch(path, { cache: "no-store" })
      : await fetch(`${API_URL}${path}`, {
          cache: "no-store",
          headers: { Accept: "application/json" },
          credentials: "omit",
        });
  } catch {
    throw new RecommendationRequestError(
      "Could not reach the recommendations service. Check your connection and try again.",
      { code: "NETWORK_ERROR" },
    );
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    throw errorFromResponse(response, payload);
  }
  return payload;
}

/**
 * Personalized "for you" recommendations for the signed-in buyer.
 * Sends the server-issued bearer token; never sends user-authored context.
 */
export async function fetchForYouRecommendations(limit = 6): Promise<RecommendationResult> {
  const safeLimit = clampRecommendationLimit(limit);
  const payload = await requestJson(`/api/recommendations/for-you?limit=${safeLimit}`, true);
  return parseRecommendationResult(payload);
}

/** Public, non-personalized trending approved products. */
export async function fetchTrendingRecommendations(limit = 6): Promise<RecommendationResult> {
  const safeLimit = clampRecommendationLimit(limit);
  const payload = await requestJson(`/api/recommendations/trending?limit=${safeLimit}`, false);
  return parseRecommendationResult(payload);
}

/** Public, non-personalized category recommendations. */
export async function fetchCategoryRecommendations(
  slug: string,
  limit = 6,
): Promise<RecommendationResult> {
  const safeLimit = clampRecommendationLimit(limit);
  const payload = await requestJson(
    `/api/recommendations/categories/${encodeURIComponent(slug)}?limit=${safeLimit}`,
    false,
  );
  return parseRecommendationResult(payload);
}

/** Public similar products for a product plus same-category related products. */
export async function fetchSimilarRecommendations(
  productId: string,
  limit = 3,
  relatedLimit = 3,
): Promise<SimilarRecommendationResult> {
  const safeLimit = clampRecommendationLimit(limit);
  const safeRelatedLimit = clampRecommendationLimit(relatedLimit);
  const payload = await requestJson(
    `/api/recommendations/products/${encodeURIComponent(productId)}/similar?limit=${safeLimit}&relatedLimit=${safeRelatedLimit}`,
    false,
  );
  return parseSimilarResult(payload);
}

/** Public category list used by homepage category discovery. */
export async function fetchDiscoveryCategories(): Promise<DiscoveryCategory[]> {
  const payload = await requestJson("/api/categories", false);
  if (!isRecord(payload) || !Array.isArray(payload.categories)) {
    throw malformedResponseError();
  }

  const seen = new Set<string>();
  const categories: DiscoveryCategory[] = [];
  for (const raw of payload.categories) {
    if (!isRecord(raw)) continue;
    if (
      typeof raw.id !== "string" ||
      typeof raw.name !== "string" ||
      typeof raw.slug !== "string" ||
      !raw.id ||
      !raw.name.trim() ||
      !raw.slug.trim() ||
      seen.has(raw.slug)
    ) {
      continue;
    }
    seen.add(raw.slug);
    categories.push({
      id: raw.id,
      name: raw.name.trim(),
      slug: raw.slug.trim(),
      description: typeof raw.description === "string" ? raw.description : "",
      productCount:
        typeof raw.productCount === "number" && Number.isFinite(raw.productCount)
          ? Math.max(0, Math.trunc(raw.productCount))
          : 0,
    });
  }
  return categories;
}
