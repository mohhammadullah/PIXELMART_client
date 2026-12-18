"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

import { ProductCard } from "@/components/products/product-card";
import { Button } from "@/components/ui/button";
import {
  type CategoryDto,
  type PublicProductDto,
  fetchCategories,
  fetchPublicProducts,
} from "@/lib/products";

export default function ExplorePage() {
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [products, setProducts] = useState<PublicProductDto[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(12);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [reloadNonce, setReloadNonce] = useState(0);

  const load = useCallback(async () => {
    const [cats, catalog] = await Promise.all([
      fetchCategories(),
      fetchPublicProducts({ page, limit }),
    ]);
    return { cats, catalog };
  }, [page, limit]);

  useEffect(() => {
    let active = true;
    load().then(
      ({ cats, catalog }) => {
        if (!active) return;
        setCategories(cats);
        setProducts(catalog.products);
        setTotal(catalog.total);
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

  const pages = Math.max(1, Math.ceil(total / limit));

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
          {total} approved product{total === 1 ? "" : "s"}
        </p>
      </div>

      {categories.length > 0 ? (
        <nav aria-label="Categories" className="mt-6 flex flex-wrap gap-2">
          <Link
            href="/explore"
            className="inline-flex min-h-11 items-center rounded-full border border-ink bg-ink px-4 text-sm font-medium text-surface"
          >
            All categories
          </Link>
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/categories/${category.slug}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-medium text-ink transition-colors hover:border-ink/40"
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
          <h2 className="font-display text-xl text-ink">No published products yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Approved digital products appear here once sellers submit listings and an admin
            approves them.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button asChild variant="outline">
              <Link href="/seller/apply">Become a seller</Link>
            </Button>
            <Button asChild variant="ghost">
              <Link href="/">Back home</Link>
            </Button>
          </div>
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
                Page {page} of {pages}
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
