import { ArrowUpRight, Menu } from "lucide-react";

import { AuthNav } from "@/components/auth/auth-nav";
import { Logo } from "@/components/brand/logo";

const links = [
  { label: "Overview", href: "/" },
  { label: "Explore", href: "/explore" },
  { label: "Design system", href: "/design-system" },
  { label: "Repository", href: "https://github.com/mohhammadullah/PIXELMART_client" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/90 backdrop-blur-sm">
      <div className="page-shell flex h-16 items-center justify-between gap-4">
        <Logo />

        <div className="hidden items-center gap-6 lg:flex">
          <nav aria-label="Primary" className="flex items-center gap-7">
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-muted transition-colors hover:text-ink"
                {...(link.href.startsWith("http")
                  ? { target: "_blank", rel: "noreferrer" }
                  : {})}
              >
                {link.label}
                {link.href.startsWith("http") ? (
                  <ArrowUpRight aria-hidden="true" className="size-3.5" />
                ) : null}
              </a>
            ))}
          </nav>
          <AuthNav />
        </div>

        <details className="group lg:hidden">
          <summary
            aria-label="Open navigation menu"
            className="flex size-11 cursor-pointer list-none items-center justify-center rounded-md border border-line text-ink [&::-webkit-details-marker]:hidden"
          >
            <Menu aria-hidden="true" className="size-5" />
          </summary>
          <nav
            aria-label="Mobile"
            className="absolute inset-x-4 top-16 flex flex-col gap-1 rounded-xl border border-line bg-surface p-2 shadow-sm"
          >
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="min-h-11 rounded-md px-3 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-muted-surface"
                {...(link.href.startsWith("http")
                  ? { target: "_blank", rel: "noreferrer" }
                  : {})}
              >
                {link.label}
              </a>
            ))}
            <div className="border-t border-line px-3 pt-2">
              <AuthNav />
            </div>
          </nav>
        </details>
      </div>
    </header>
  );
}
