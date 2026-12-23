"use client";

import Link from "next/link";
import { Search } from "lucide-react";

import { AuthNav } from "@/components/auth/auth-nav";
import { Logo } from "@/components/brand/logo";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-sm">
      <div className="page-shell flex h-16 items-center justify-between gap-4">
        <Logo />

        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/explore"
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-full text-[#64748B] transition-colors hover:bg-[#D1FAE5] hover:text-[#064E3B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
            aria-label="Search products"
            title="Search products"
          >
            <Search className="size-5" aria-hidden="true" />
          </Link>
          <AuthNav />
        </div>
      </div>
    </header>
  );
}
