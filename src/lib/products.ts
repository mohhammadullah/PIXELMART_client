import { apiFetch, tokenStore } from "@/lib/session";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export type ProductStatus = "draft" | "pending" | "approved" | "rejected";

export type CategoryDto = {
  id: string;
  name: string;
  slug: string;
  description: string;
  productCount: number;
};

export type UploadedFileDto = {
  id: string;
  purpose: "asset" | "preview";
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  checksumSha256: string;
  createdAt: string;
};

export type PublicProductDto = {
  id: string;
  title: string;
  slug: string;
  summary: string;
  description: string;
  whatsIncluded: string[];
  category: { id: string; name: string; slug: string } | null;
  tags: string[];
  priceCents: number;
  currency: "usd";
  seller: { id: string; name: string; storeName: string } | null;
  status: ProductStatus;
  fileInfo: { mimeType: string; sizeBytes: number } | null;
  hasPreviewImage: boolean;
  previewUrl: string | null;
  ratingAvg: number;
  ratingCount: number;
  salesCount: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type SellerProductDto = PublicProductDto & {
  fileId: string;
  previewFileId: string | null;
  sellerPreviewUrl: string | null;
  file: { id: string; originalName: string; mimeType: string; sizeBytes: number } | null;
  moderationReason: string | null;
  moderatedBy: string | null;
  moderatedAt: string | null;
};

export function formatPriceCents(priceCents: number): string {
  if (priceCents === 0) return "Free";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(priceCents / 100);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatMimeLabel(mimeType: string | undefined): string {
  if (!mimeType) return "Digital file";
  const map: Record<string, string> = {
    "application/zip": "ZIP",
    "application/pdf": "PDF",
    "application/json": "JSON",
    "text/markdown": "Markdown",
    "text/plain": "Text",
    "image/png": "PNG",
    "image/jpeg": "JPEG",
    "image/webp": "WebP",
    "image/svg+xml": "SVG",
    "font/woff2": "WOFF2",
    "font/ttf": "TTF",
    "font/otf": "OTF",
  };
  return map[mimeType] ?? "Digital file";
}

export async function uploadSellerFile(
  file: File,
  purpose: "asset" | "preview",
): Promise<{ file?: UploadedFileDto; error?: string }> {
  const form = new FormData();
  form.append("purpose", purpose);
  form.append("file", file);

  const headers = new Headers();
  const token = tokenStore.get();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${API_URL}/api/seller/files`, {
    method: "POST",
    headers,
    body: form,
    credentials: "include",
  });

  const data = (await response.json()) as { file?: UploadedFileDto; error?: string };
  if (!response.ok || !data.file) {
    return { error: data.error ?? "File upload failed." };
  }
  return { file: data.file };
}

export async function fetchCategories(): Promise<CategoryDto[]> {
  const response = await fetch(`${API_URL}/api/categories`, {
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) return [];
  const data = (await response.json()) as { categories: CategoryDto[] };
  return data.categories;
}

export type PublicProductSort = "newest" | "price-asc" | "price-desc" | "best-selling";

export type PublicProductListParams = {
  category?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  fileType?: string;
  sort?: PublicProductSort;
  page?: number;
  limit?: number;
};

export type PublicProductListResponse = {
  products: PublicProductDto[];
  total: number;
  page: number;
  limit: number;
  totalPages?: number;
  category?: CategoryDto | null;
};

export async function fetchPublicProducts(
  params?: PublicProductListParams,
): Promise<PublicProductListResponse> {
  const qs = new URLSearchParams();
  if (params?.category) qs.set("category", params.category);
  if (params?.search) qs.set("search", params.search);
  if (params?.minPrice !== undefined) qs.set("minPrice", String(params.minPrice));
  if (params?.maxPrice !== undefined) qs.set("maxPrice", String(params.maxPrice));
  if (params?.minRating !== undefined) qs.set("minRating", String(params.minRating));
  if (params?.fileType) qs.set("fileType", params.fileType);
  if (params?.sort) qs.set("sort", params.sort);
  if (params?.page) qs.set("page", String(params.page));
  if (params?.limit) qs.set("limit", String(params.limit));

  const response = await fetch(`${API_URL}/api/products?${qs.toString()}`, {
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    return { products: [], total: 0, page: 1, limit: params?.limit ?? 12, category: null };
  }
  return (await response.json()) as PublicProductListResponse;
}

export async function fetchCategoryProducts(
  slug: string,
  page = 1,
  limit = 12,
): Promise<{
  category: CategoryDto | null;
  products: PublicProductDto[];
  total: number;
  page: number;
  limit: number;
}> {
  const response = await fetch(
    `${API_URL}/api/categories/${encodeURIComponent(slug)}?page=${page}&limit=${limit}`,
    {
      cache: "no-store",
      headers: { Accept: "application/json" },
    },
  );
  if (!response.ok) {
    return { category: null, products: [], total: 0, page, limit };
  }
  return (await response.json()) as {
    category: CategoryDto;
    products: PublicProductDto[];
    total: number;
    page: number;
    limit: number;
  };
}

export async function fetchPublicProduct(idOrSlug: string): Promise<PublicProductDto | null> {
  const response = await fetch(`${API_URL}/api/products/${encodeURIComponent(idOrSlug)}`, {
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) return null;
  const data = (await response.json()) as { product: PublicProductDto };
  return data.product;
}

// ============================================================================
// Wishlist Types & API
// ============================================================================

export type WishlistItemDto = {
  productId: string;
  addedAt: string;
  product: PublicProductDto;
};

export type WishlistListResponse = {
  items: WishlistItemDto[];
  total: number;
  page: number;
  limit: number;
};

export type WishlistCheckResponse = {
  inWishlist: boolean;
  productId: string;
  addedAt?: string;
};

export async function fetchWishlist(page = 1, limit = 20): Promise<WishlistListResponse> {
  const response = await apiFetch(`/api/buyer/wishlist?page=${page}&limit=${limit}`);
  if (!response.ok) {
    return { items: [], total: 0, page, limit };
  }
  return (await response.json()) as WishlistListResponse;
}

export async function addToWishlist(productId: string): Promise<{ item: WishlistItemDto } | { error: string }> {
  const response = await apiFetch("/api/buyer/wishlist", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ productId }),
  });
  const data = await response.json();
  if (!response.ok) {
    return { error: data?.error ?? "Could not add to wishlist." };
  }
  return { item: data.item };
}

export async function removeFromWishlist(productId: string): Promise<{ removed: boolean; productId: string } | { error: string }> {
  const response = await apiFetch(`/api/buyer/wishlist/${encodeURIComponent(productId)}`, {
    method: "DELETE",
  });
  const data = await response.json();
  if (!response.ok) {
    return { error: data?.error ?? "Could not remove from wishlist." };
  }
  return data as { removed: boolean; productId: string };
}

export async function checkWishlist(productId: string): Promise<WishlistCheckResponse> {
  const response = await apiFetch(`/api/buyer/wishlist/check/${encodeURIComponent(productId)}`);
  if (!response.ok) {
    return { inWishlist: false, productId };
  }
  return (await response.json()) as WishlistCheckResponse;
}
