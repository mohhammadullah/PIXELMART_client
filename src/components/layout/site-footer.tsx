import Link from "next/link";

import { Logo } from "@/components/brand/logo";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="page-shell flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2">
          <Logo />
          <p className="max-w-sm text-sm text-muted-foreground">
            A curated marketplace for independent digital makers. Every listing is reviewed
            before it reaches the shelf.
          </p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
          <Link href="/explore" className="hover:text-ink">Explore</Link>
          <Link href="/seller/apply" className="hover:text-ink">Become a seller</Link>
          <Link href="/design-system" className="hover:text-ink">Design system</Link>
        </nav>
      </div>
    </footer>
  );
}
