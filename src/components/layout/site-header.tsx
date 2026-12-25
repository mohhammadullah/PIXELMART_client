"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, Search, X } from "lucide-react";

import { AuthNav } from "@/components/auth/auth-nav";
import { Logo } from "@/components/brand/logo";

const siteLinks = [
  { href: "/", label: "Home" },
  { href: "/explore", label: "Explore Products" },
  { href: "/seller/apply", label: "Become a Seller" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-sm">
      <div className="page-shell flex h-16 items-center justify-between gap-3">
        <Logo />

        <div className="flex items-center gap-1.5 sm:gap-3">
          <Link
            href="/explore"
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-full text-[#64748B] transition-colors hover:bg-[#D1FAE5] hover:text-[#064E3B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
            aria-label="Search products"
            title="Search products"
          >
            <Search className="size-5" aria-hidden="true" />
          </Link>
          <AuthNav />
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? "Close site navigation" : "Open site navigation"}
            aria-expanded={menuOpen}
            aria-controls="site-navigation-menu"
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-[#D1FAE5] bg-white text-[#064E3B] transition-colors hover:bg-[#D1FAE5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
          >
            {menuOpen ? (
              <X className="size-5" aria-hidden="true" />
            ) : (
              <Menu className="size-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {menuOpen ? (
        <nav
          id="site-navigation-menu"
          aria-label="Site menu"
          className="border-t border-[#E2E8F0] bg-white shadow-sm"
        >
          <div className="page-shell grid gap-1 py-3 sm:grid-cols-2 lg:grid-cols-3">
            {siteLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-ink transition-colors hover:bg-[#D1FAE5]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </nav>
      ) : null}
    </header>
  );
}
