"use client";

import Link from "next/link";

import { CategoryDiscovery } from "@/components/products/category-discovery";
import { Button } from "@/components/ui/button";

/**
 * Categories index. Existing "Browse categories" links point here; the cards
 * are rendered from the live categories API by CategoryDiscovery.
 */
export default function CategoriesPage() {
  return (
    <div className="page-shell py-16">
      <header className="mb-12">
        <p className="eyebrow">Catalog taxonomy</p>
        <h1 className="mt-4 text-title">Browse categories</h1>
        <p className="measure mt-4 text-muted-foreground">
          Explore approved digital goods by craft. Counts come from the live catalog and update
          as sellers publish and admins approve listings.
        </p>
      </header>

      <CategoryDiscovery limit={24} />

      <div className="mt-12 flex flex-wrap gap-3">
        <Button asChild variant="outline">
          <Link href="/explore">Browse all products</Link>
        </Button>
        <Button asChild variant="ghost">
          <Link href="/">Back home</Link>
        </Button>
      </div>
    </div>
  );
}
