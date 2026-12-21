import Link from "next/link";

import type { MouseEventHandler } from "react";

import { cn } from "@/lib/utils";

export function PixelMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      role="img"
      aria-label="PixelMart mark"
      className={cn("size-7 text-primary", className)}
      fill="none"
    >
      <rect x="1.5" y="11" width="9" height="9" rx="2" fill="currentColor" />
      <rect x="11.5" y="4" width="9" height="9" rx="2" fill="currentColor" opacity="0.5" />
      <rect x="11.5" y="19" width="9" height="9" rx="2" fill="currentColor" opacity="0.5" />
      <rect x="21.5" y="11" width="9" height="9" rx="2" fill="currentColor" />
    </svg>
  );
}

export function Logo({ className, onClick }: { className?: string; onClick?: MouseEventHandler<HTMLAnchorElement> }) {
  return (
    <Link
      href="/"
      className={cn("inline-flex items-center gap-2.5 rounded-md", className)}
      aria-label="PixelMart home"
      {...(onClick ? { onClick } : {})}
    >
      <PixelMark />
      <span className="font-display text-xl font-semibold tracking-tight text-ink">
        PixelMart
      </span>
    </Link>
  );
}
