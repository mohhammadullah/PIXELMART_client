"use client";

import { useEffect, useRef, useState } from "react";

import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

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
    "inline-flex min-h-11 items-center gap-1 text-sm font-medium transition-colors",
    active ? "text-ink" : "text-muted hover:text-ink",
  ].join(" ");
}

export function SiteHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);

  // Close the mobile menu on outside click.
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

  // Close the mobile menu with the Escape key (keyboard accessibility).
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
      className="sticky top-0 z-40 border-b border-line bg-canvas/90 backdrop-blur-sm"
    >
      <div className="page-shell flex h-16 items-center justify-between gap-4">
        <Logo onClick={() => setMenuOpen(false)} />

        <nav aria-label="Primary" className="hidden items-center gap-6 lg:flex">
          {links.map((link) => {
            const active = isLinkActive(pathname, link.href);
            return (
              <a
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={linkClassName(active)}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        <div className="flex min-w-0 items-center gap-3">
          <AuthNav />
          <button
            type="button"
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-md border border-line text-ink transition-colors hover:bg-muted-surface lg:hidden"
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
          className="border-t border-line bg-canvas p-4 lg:hidden"
        >
          {links.map((link) => {
            const active = isLinkActive(pathname, link.href);
            return (
              <a
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className="min-h-11 rounded-md px-3 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-muted-surface"
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
              </a>
            );
          })}
        </nav>
      ) : null}
    </header>
  );
}
