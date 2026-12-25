"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";

import { ProductCard } from "@/components/products/product-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  type CategoryDto,
  type PublicProductDto,
  type PublicProductListParams,
  type PublicProductSort,
  fetchCategories,
  fetchPublicProducts,
} from "@/lib/products";

const SORT_OPTIONS: Array<{ value: PublicProductSort; label: string }> = [
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "best-selling", label: "Best Selling / Most Popular" },
];

const LIMIT_OPTIONS = [12, 24, 48] as const;

const RATING_OPTIONS = [
  { value: "", label: "Any rating" },
  { value: "4", label: "4★ & up" },
  { value: "3", label: "3★ & up" },
  { value: "2", label: "2★ & up" },
  { value: "1", label: "1★ & up" },
] as const;

const FILE_TYPE_OPTIONS = [
  { value: "", label: "All file types" },
  { value: "zip", label: "ZIP archives" },
  { value: "pdf", label: "PDF guides" },
  { value: "text", label: "Plain text" },
  { value: "md", label: "Markdown" },
  { value: "json", label: "JSON" },
  { value: "png", label: "PNG images" },
  { value: "svg", label: "SVG vectors" },
] as const;

function sortLabel(value: PublicProductSort): string {
  switch (value) {
    case "newest":
      return "Sorted by newest";
    case "price-asc":
      return "Price: Low to High";
    case "price-desc":
      return "Price: High to Low";
    case "best-selling":
      return "Best Selling / Most Popular";
    default:
      return "Sorted by newest";
  }
}

function ExploreContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const selectedCategory = searchParams.get("category");
  const initialQuery = searchParams.get("q") ?? searchParams.get("search") ?? "";

  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [products, setProducts] = useState<PublicProductDto[]>([]);
  const [total, setTotal] = useState(0);
  const [backendTotalPages, setBackendTotalPages] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(12);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [minPrice, setMinPrice] = useState<number | "" | null>(null);
  const [maxPrice, setMaxPrice] = useState<number | "" | null>(null);
  const [minRating, setMinRating] = useState<number | "">("");
  const [fileType, setFileType] = useState<string>("");
  const [sort, setSort] = useState<PublicProductSort>("newest");
  const [showFilters, setShowFilters] = useState(false);

  const [reloadNonce, setReloadNonce] = useState(0);

  const buildParams = useCallback((): PublicProductListParams => {
    const params: PublicProductListParams = { sort, page, limit };
    if (selectedCategory) params.category = selectedCategory;
    if (searchQuery) params.search = searchQuery;
    // The public API filters on integer cents; the price inputs are in dollars.
    if (minPrice !== null && minPrice !== "" && Number.isFinite(Number(minPrice))) {
      params.minPrice = Math.max(0, Math.round(Number(minPrice) * 100));
    }
    if (maxPrice !== null && maxPrice !== "" && Number.isFinite(Number(maxPrice))) {
      params.maxPrice = Math.max(0, Math.round(Number(maxPrice) * 100));
    }
    if (minRating !== "") params.minRating = Number(minRating);
    if (fileType) params.fileType = fileType;
    return params;
  }, [selectedCategory, searchQuery, minPrice, maxPrice, minRating, fileType, sort, page, limit]);

  const load = useCallback(async () => {
    const [cats, catalog] = await Promise.all([
      fetchCategories(),
      fetchPublicProducts(buildParams()),
    ]);
    return { cats, catalog };
  }, [buildParams]);

  useEffect(() => {
    let active = true;
    load().then(
      ({ cats, catalog }) => {
        if (!active) return;
        setCategories(cats);
        setProducts(catalog.products);
        setTotal(catalog.total);
        setBackendTotalPages(catalog.totalPages ?? null);
        setError(null);
        setLoading(false);
      },
      () => {
        if (!active) return;
        setError("Could not load the catalog right now. Please try again.");
        setLoading(false);
      },
    );
    return () => {
      active = false;
    };
  }, [load, reloadNonce]);

  const pages = Math.max(1, backendTotalPages ?? Math.ceil(total / limit));

  const applyFilters = () => {
    setPage(1);
    setReloadNonce((n) => n + 1);
  };

  const hasActiveFilters =
    selectedCategory ||
    searchQuery ||
    (minPrice !== null && minPrice !== "") ||
    (maxPrice !== null && maxPrice !== "") ||
    minRating !== "" ||
    fileType !== "";

  const clearFilters = () => {
    router.replace(pathname, { scroll: false });
    setSearchQuery("");
    setMinPrice(null);
    setMaxPrice(null);
    setMinRating("");
    setFileType("");
    setSort("newest");
    setPage(1);
    setReloadNonce(n => n + 1);
  };

  const handleCategoryClick = useCallback(
    (categorySlug: string | null) => {
      const params = new URLSearchParams(searchParams.toString());
      if (categorySlug) {
        params.set("category", categorySlug);
      } else {
        params.delete("category");
      }
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
      setPage(1);
    },
    [pathname, router, searchParams],
  );

  return (
    <div className="page-shell py-16">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-8">
        <div>
          <p className="eyebrow">Catalog</p>
          <h1 className="mt-3 text-title">Explore digital goods</h1>
          <p className="measure mt-3 text-sm text-muted-foreground">
            Approved releases from independent PixelMart sellers. Every item shown here has
            passed moderation review.
          </p>
        </div>
        <p className="text-sm text-muted-foreground">
          {total} approved product{total === 1 ? "" : "s"} · {sortLabel(sort)}
        </p>
      </div>

      {/* Search Bar */}
      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" aria-hidden="true" />
          <Input
            type="search"
            placeholder="Search products..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                setPage(1);
                setReloadNonce(n => n + 1);
              }
            }}
            className="pl-10"
            aria-label="Search products"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={showFilters ? "default" : "outline"}
            size="sm"
            onClick={() => setShowFilters(!showFilters)}
            aria-expanded={showFilters}
            aria-controls="filters-panel"
          >
            Filters
          </Button>

          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value as PublicProductSort);
              setPage(1);
              setReloadNonce(n => n + 1);
            }}
            className="h-10 rounded-md border border-input bg-surface px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
            aria-label="Sort by"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            value={limit}
            onChange={(e) => {
              setLimit(Number(e.target.value));
              setPage(1);
              setReloadNonce(n => n + 1);
            }}
            className="h-10 rounded-md border border-input bg-surface px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
            aria-label="Results per page"
          >
            {LIMIT_OPTIONS.map((l) => (
              <option key={l} value={l}>
                {l} per page
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Filters Panel */}
      <div
        id="filters-panel"
        className={`mt-4 transition-all duration-200 ${showFilters ? "block" : "hidden"}`}
        aria-hidden={!showFilters}
      >
        <div className="rounded-xl border border-line bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <h2 className="font-display text-lg text-ink">Filters</h2>
            {hasActiveFilters && (
              <>
                <Button variant="ghost" size="sm" onClick={clearFilters}>
                  Clear all
                </Button>
                <span className="mx-2 text-xs text-muted-foreground">·</span>
                <Button variant="ghost" size="sm" onClick={() => {
                  setShowFilters(false);
                  clearFilters();
                }}>
                  Reset
                </Button>
              </>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* Category Filter */}
            <div className="space-y-2">
              <label htmlFor="category-filter" className="text-sm font-medium text-ink">
                Category
              </label>
              <select
                id="category-filter"
                value={selectedCategory ?? ""}
                onChange={(e) => handleCategoryClick(e.target.value || null)}
                className="h-10 w-full rounded-md border border-input bg-surface px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              >
                <option value="">All categories</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.slug}>
                    {category.name} ({category.productCount})
                  </option>
                ))}
              </select>
            </div>

            {/* Price Range */}
            <div className="space-y-2 sm:col-span-2">
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="min-price" className="text-sm font-medium text-ink">Price range</label>
                <Button variant="outline" size="sm" onClick={applyFilters}>
                  Apply
                </Button>
              </div>
              <div className="flex items-center gap-2">
                <Input
                  id="min-price"
                  type="number"
                  placeholder="Min"
                  value={minPrice === null ? "" : minPrice}
                  onChange={(e) => setMinPrice(e.target.value === "" ? null : e.target.valueAsNumber)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") applyFilters();
                  }}
                  min={0}
                  step={1}
                  className="w-24"
                  aria-label="Minimum price in dollars"
                />
                <span className="text-muted-foreground">–</span>
                <Input
                  type="number"
                  placeholder="Max"
                  value={maxPrice === null ? "" : maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value === "" ? null : e.target.valueAsNumber)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") applyFilters();
                  }}
                  min={0}
                  step={1}
                  className="w-24"
                  aria-label="Maximum price in dollars"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="rating-filter" className="text-sm font-medium text-ink">
                Minimum rating
              </label>
              <select
                id="rating-filter"
                value={minRating}
                onChange={(e) => {
                  setMinRating(e.target.value === "" ? "" : Number(e.target.value));
                  applyFilters();
                }}
                className="h-10 w-full rounded-md border border-input bg-surface px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              >
                {RATING_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label htmlFor="file-type-filter" className="text-sm font-medium text-ink">
                File type
              </label>
              <select
                id="file-type-filter"
                value={fileType}
                onChange={(e) => {
                  setFileType(e.target.value);
                  applyFilters();
                }}
                className="h-10 w-full rounded-md border border-input bg-surface px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              >
                {FILE_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {categories.length > 0 && !showFilters ? (
        <nav aria-label="Categories" className="mt-6 flex flex-wrap gap-2">
          <Link
            href="/explore"
            onClick={() => setPage(1)}
            className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium transition-colors ${
              !selectedCategory
                ? "border-ink bg-ink text-surface"
                : "border-line bg-surface text-ink hover:border-ink/40"
            }`}
          >
            All categories
          </Link>
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/explore?category=${category.slug}`}
              onClick={() => setPage(1)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors ${
                selectedCategory === category.slug
                  ? "border-ink bg-ink text-surface"
                  : "border-line bg-surface text-ink hover:border-ink/40"
              }`}
            >
              <span>{category.name}</span>
              <span className="font-mono text-xs text-muted-foreground">
                {category.productCount}
              </span>
            </Link>
          ))}
        </nav>
      ) : null}

      {error ? (
        <div role="alert" className="mt-10 rounded-xl border border-destructive/40 bg-surface p-6">
          <p className="text-sm text-danger-brand">{error}</p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => {
              setLoading(true);
              setError(null);
              setReloadNonce((n) => n + 1);
            }}
          >
            Retry
          </Button>
        </div>
      ) : loading ? (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="h-80 animate-pulse rounded-xl border border-line bg-muted-surface" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="mt-10 rounded-xl border border-line bg-surface p-10 text-center">
          <h2 className="font-display text-xl text-ink">No products found</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            {hasActiveFilters
              ? "Try adjusting your filters or search terms to find what you're looking for."
              : "Approved digital products appear here once sellers submit listings and an admin approves them."}
          </p>
          {!hasActiveFilters && (
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button asChild variant="outline">
                <Link href="/seller/apply">Become a seller</Link>
              </Button>
              <Button asChild variant="ghost">
                <Link href="/">Back home</Link>
              </Button>
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {pages > 1 ? (
            <div className="mt-10 flex items-center justify-between border-t border-line pt-6">
              <p className="text-xs text-muted-foreground">
                Page {page} of {pages} · {total} product{total === 1 ? "" : "s"}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page === 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Prev
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page === pages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense
      fallback={
        <div className="page-shell py-16">
          <div className="h-10 w-64 animate-pulse rounded bg-muted-surface" />
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="h-80 animate-pulse rounded-xl border border-line bg-muted-surface"
              />
            ))}
          </div>
        </div>
      }
    >
      <ExploreContent />
    </Suspense>
  );
}
