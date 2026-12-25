import Link from "next/link";

import type { MouseEventHandler } from "react";

import { cn } from "@/lib/utils";

/** Original PixelMart mark: geometric pixel "P" in the brand emerald palette. */
export function PixelMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      role="img"
      aria-label="PixelMart mark"
      className={cn("size-8 shrink-0", className)}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="pmg-mark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill="#064E3B" />
      <g fill="url(#pmg-mark)">
        <rect x="16" y="14" width="10" height="10" rx="3" />
        <rect x="28" y="14" width="10" height="10" rx="3" />
        <rect x="40" y="14" width="10" height="10" rx="3" fill="#34D399" />
        <rect x="16" y="26" width="10" height="10" rx="3" />
        <rect x="28" y="26" width="10" height="10" rx="3" />
        <rect x="40" y="26" width="10" height="10" rx="3" />
        <rect x="16" y="38" width="10" height="10" rx="3" />
      </g>
      <rect x="42" y="40" width="6" height="6" rx="2" fill="#D1FAE5" opacity="0.9" />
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
        Pixel<span className="text-primary">Mart</span>
      </span>
    </Link>
  );
}
