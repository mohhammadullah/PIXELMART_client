"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";

import { CategoryRecommendations } from "@/components/products/category-recommendations";
import { ProductCard } from "@/components/products/product-card";
import { Button } from "@/components/ui/button";
import {
  type CategoryDto,
  type PublicProductDto,
  fetchCategories,
  fetchCategoryProducts,
} from "@/lib/products";

export default function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const [category, setCategory] = useState<CategoryDto | null>(null);
  const [allCategories, setAllCategories] = useState<CategoryDto[]>([]);
  const [products, setProducts] = useState<PublicProductDto[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(12);
  const [loading, setLoading] = useState(true);
  const [notFoundState, setNotFoundState] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setNotFoundState(false);
    const [cats, result] = await Promise.all([
      fetchCategories(),
      fetchCategoryProducts(slug, page, limit),
    ]);
    setAllCategories(cats);
    if (!result.category) {
      setNotFoundState(true);
      setCategory(null);
      setProducts([]);
      setTotal(0);
    } else {
      setCategory(result.category);
      setProducts(result.products);
      setTotal(result.total);
    }
    setLoading(false);
  }, [slug, page, limit]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const pages = Math.max(1, Math.ceil(total / limit));

  if (loading) {
    return (
      <div className="page-shell py-16">
        <div className="h-5 w-32 animate-pulse rounded bg-muted-surface" />
        <div className="mt-4 h-10 w-64 animate-pulse rounded bg-muted-surface" />
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="h-80 animate-pulse rounded-xl border border-line bg-muted-surface" />
          ))}
        </div>
      </div>
    );
  }

  if (notFoundState || !category) {
    return (
      <div className="page-shell py-16">
        <p className="eyebrow">Category</p>
        <h1 className="mt-3 text-title">Category not found</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          The category &ldquo;{slug}&rdquo; does not exist.
        </p>
        <div className="mt-6">
          <Button asChild variant="outline">
            <Link href="/explore">Back to explore</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-shell py-16">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-8">
        <div>
          <Link
            href="/explore"
            className="inline-flex min-h-11 items-center text-sm font-medium text-primary"
          >
            ← All categories
          </Link>
          <h1 className="mt-2 text-title">{category.name}</h1>
          <p className="measure mt-3 text-sm text-muted-foreground">{category.description}</p>
        </div>
        <p className="text-sm text-muted-foreground">
          {total} product{total === 1 ? "" : "s"}
        </p>
      </div>

      {allCategories.length > 0 ? (
        <nav aria-label="Categories" className="mt-6 flex flex-wrap gap-2">
          {allCategories.map((item) => {
            const active = item.slug === category.slug;
            return (
              <Link
                key={item.id}
                href={`/categories/${item.slug}`}
                className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors ${
                  active
                    ? "border-ink bg-ink text-surface"
                    : "border-line bg-surface text-ink hover:border-ink/40"
                }`}
              >
                <span>{item.name}</span>
                <span className={`font-mono text-xs ${active ? "text-surface/80" : "text-muted-foreground"}`}>
                  {item.productCount}
                </span>
              </Link>
            );
          })}
        </nav>
      ) : null}

      {products.length === 0 ? (
        <div className="mt-10 rounded-xl border border-line bg-surface p-10 text-center">
          <h2 className="font-display text-xl text-ink">No products in {category.name} yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Approved listings assigned to {category.name} will show up here.
          </p>
          <div className="mt-6">
            <Button asChild variant="outline">
              <Link href="/explore">Browse all categories</Link>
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

      {products.length > 0 ? (
        <div className="mt-16 border-t border-line pt-12">
          <CategoryRecommendations
            slug={category.slug}
            categoryName={category.name}
            limit={6}
          />
        </div>
      ) : null}
    </div>
  );
}
