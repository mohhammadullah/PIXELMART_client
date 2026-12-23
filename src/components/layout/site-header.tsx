"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search, X } from "lucide-react";

import { AuthNav } from "@/components/auth/auth-nav";
import { Logo } from "@/components/brand/logo";

type NavLink = {
  label: string;
  href: string;
};

const links: NavLink[] = [
  { label: "Overview", href: "/" },
  { label: "Explore", href: "/explore" },
  { label: "Categories", href: "/categories" },
  { label: "AI Assistant", href: "/assistant" },
];

function isLinkActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function linkClassName(active: boolean): string {
  return [
    "inline-flex min-h-11 items-center text-sm font-medium transition-colors",
    active ? "text-ink" : "text-muted-foreground hover:text-ink",
  ].join(" ");
}

export function SiteHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onMouseDown = (event: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 border-b border-line/80 bg-canvas/92 backdrop-blur-md"
    >
      <div className="page-shell flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          <Logo onClick={() => setMenuOpen(false)} />
          <nav aria-label="Primary" className="hidden items-center gap-6 lg:flex">
            {links.map((link) => {
              const active = isLinkActive(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={linkClassName(active)}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <Link
            href="/explore"
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted-surface hover:text-ink"
            aria-label="Search products"
            title="Search products"
          >
            <Search className="size-5" aria-hidden="true" />
          </Link>
          <AuthNav />
          <button
            type="button"
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg border border-line text-ink transition-colors hover:bg-muted-surface lg:hidden"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X aria-hidden="true" className="size-5" /> : <Menu aria-hidden="true" className="size-5" />}
          </button>
        </div>
      </div>

      {menuOpen ? (
        <nav
          id="mobile-nav"
          aria-label="Mobile"
          className="border-t border-line bg-canvas px-4 py-3 lg:hidden"
        >
          <div className="grid gap-1">
            {links.map((link) => {
              const active = isLinkActive(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={[
                    "inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium transition-colors",
                    active ? "bg-violet-soft text-ink" : "text-muted-foreground hover:bg-muted-surface hover:text-ink",
                  ].join(" ")}
                  onClick={() => setMenuOpen(false)}
                >
                  {link.label}
                </Link>
              );
            })}
            <Link
              href="/explore"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted-surface hover:text-ink"
              onClick={() => setMenuOpen(false)}
            >
              <Search className="size-4" aria-hidden="true" />
              Search products
            </Link>
          </div>
        </nav>
      ) : null}
    </header>
  );
}
