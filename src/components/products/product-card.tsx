"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, Loader2 } from "lucide-react";

import { useSession } from "@/components/auth/session-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import {
  API_URL,
  type PublicProductDto,
  checkWishlist,
  addToWishlist,
  removeFromWishlist,
  formatBytes,
  formatMimeLabel,
  formatPriceCents,
} from "@/lib/products";

export function ProductCard({ product }: { product: PublicProductDto }) {
  const { user } = useSession();
  const previewSrc = product.previewUrl ? `${API_URL}${product.previewUrl}` : null;
  const [inWishlist, setInWishlist] = useState(false);
  const [wishlistChecked, setWishlistChecked] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const canUseWishlist = user?.role === "buyer";

  useEffect(() => {
    if (!canUseWishlist) return;
    let active = true;
    void checkWishlist(product.id).then((result) => {
      if (!active) return;
      setInWishlist(result.inWishlist);
      setWishlistChecked(true);
    });
    return () => {
      active = false;
    };
  }, [product.id, canUseWishlist]);

  const checking = canUseWishlist && !wishlistChecked;

  const handleToggleWishlist = async () => {
    if (!canUseWishlist) return;
    setToggling(true);
    if (inWishlist) {
      const result = await removeFromWishlist(product.id);
      if (!("error" in result)) {
        setInWishlist(false);
      }
    } else {
      const result = await addToWishlist(product.id);
      if (!("error" in result)) {
        setInWishlist(true);
      }
    }
    setToggling(false);
  };

  return (
    <Card className="group relative flex h-full flex-col overflow-hidden transition-colors hover:border-ink/30">
      <div className="relative">
        <Link
          href={`/products/${product.slug}`}
          className="block aspect-[4/3] w-full overflow-hidden border-b border-line bg-muted-surface focus-visible:outline-offset-[-2px]"
        >
          {previewSrc && !imgFailed ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewSrc}
              alt={product.title}
              loading="lazy"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover transition-opacity duration-200 group-hover:opacity-95"
            />
          ) : (
            <div className="flex h-full w-full flex-col justify-between p-5">
              <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
                <span className="h-2 rounded-sm bg-primary/30" />
                <span className="h-2 rounded-sm bg-line" />
                <span className="h-2 rounded-sm bg-mint/40" />
                <span className="h-2 rounded-sm bg-line" />
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  {product.category?.name ?? "Digital product"}
                </p>
                <p className="mt-1 font-display text-lg text-ink line-clamp-2">
                  {product.title}
                </p>
              </div>
              <p className="font-mono text-xs text-muted-foreground">
                {formatMimeLabel(product.fileInfo?.mimeType)}
                {product.fileInfo ? ` · ${formatBytes(product.fileInfo.sizeBytes)}` : ""}
              </p>
            </div>
          )}
        </Link>
        {/* Wishlist button overlay on image (kept outside the link for valid, accessible markup) */}
        {canUseWishlist ? (
          <div className="absolute top-2 right-2 z-10">
            <Button
              variant="ghost"
              size="icon"
              className={`h-8 w-8 rounded-full ${
                inWishlist ? "text-danger-brand hover:bg-danger-brand/10" : "text-muted-foreground hover:bg-muted-foreground/10"
              } ${checking || toggling ? "opacity-50 pointer-events-none" : ""}`}
              onClick={handleToggleWishlist}
              disabled={checking || toggling}
              aria-label={inWishlist ? `Remove ${product.title} from wishlist` : `Add ${product.title} to wishlist`}
              aria-pressed={inWishlist}
            >
              {toggling ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Heart
                  className={`h-4 w-4 ${inWishlist ? "fill-current" : ""}`}
                  aria-hidden="true"
                />
              )}
            </Button>
          </div>
        ) : null}
      </div>

      <CardHeader className="pb-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {product.category ? (
            <Link
              href={`/categories/${product.category.slug}`}
              className="inline-flex min-h-7 items-center"
            >
              <Badge variant="outline">{product.category.name}</Badge>
            </Link>
          ) : (
            <Badge variant="outline">Digital craft</Badge>
          )}
          <span className="font-mono text-sm font-semibold tabular-nums text-ink">
            {formatPriceCents(product.priceCents)}
          </span>
        </div>
        <h2 className="mt-2 font-display text-lg leading-snug text-ink">
          <Link href={`/products/${product.slug}`} className="hover:text-primary">
            {product.title}
          </Link>
        </h2>
      </CardHeader>

      <CardContent className="flex-1 pb-4">
        <p className="text-sm text-muted-foreground line-clamp-2">{product.summary}</p>
      </CardContent>

      <CardFooter className="border-t border-line pt-3 pb-4 text-xs text-muted-foreground">
        <div className="flex w-full items-center justify-between gap-3">
          <span className="truncate">by {product.seller?.storeName ?? "Independent maker"}</span>
          <span className="shrink-0 font-mono">
            {formatMimeLabel(product.fileInfo?.mimeType)}
          </span>
        </div>
      </CardFooter>
    </Card>
  );
}
