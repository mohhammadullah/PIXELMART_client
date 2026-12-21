import Link from "next/link";

import { Logo } from "@/components/brand/logo";

type FooterLinkItem = {
  label: string;
  href: string;
  external?: boolean;
};

const exploreLinks: FooterLinkItem[] = [
  { label: "Explore", href: "/explore" },
  { label: "Categories", href: "/categories" },
  { label: "AI Assistant", href: "/assistant" },
];

const buyerHelpLinks: FooterLinkItem[] = [
  { label: "Sign in", href: "/sign-in" },
  { label: "Account", href: "/account" },
  { label: "Buyer orders", href: "/buyer/orders" },
];

const sellerLinks: FooterLinkItem[] = [
  { label: "Become a seller", href: "/seller/apply" },
  { label: "Seller workspace", href: "/seller" },
  { label: "Seller orders", href: "/seller/orders" },
];

const platformLinks: FooterLinkItem[] = [
  { label: "Design system", href: "/design-system" },
  {
    label: "Repository",
    href: "https://github.com/mohhammadullah/PIXELMART_client",
    external: true,
  },
];

function FooterLink({ label, href }: { label: string; href: string }) {
  if (href.startsWith("http")) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className="hover:text-ink">
        {label}
      </a>
    );
  }
  return (
    <Link href={href} className="hover:text-ink">
      {label}
    </Link>
  );
}

function FooterSection({ title, links }: { title: string; links: FooterLinkItem[] }) {
  return (
    <nav aria-label={title}>
      <h2 className="text-sm font-semibold text-ink">{title}</h2>
      <ul className="mt-3 flex flex-col gap-2">
        {links.map((link) => (
          <li key={link.href}>
            <FooterLink label={link.label} href={link.href} />
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-24 border-t border-line">
      <div className="page-shell flex flex-col gap-8 py-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          <div className="flex flex-col gap-3 lg:col-span-2">
            <Logo />
            <p className="max-w-sm text-sm text-muted-foreground">
              A curated marketplace for independent digital makers. Every listing is
              reviewed before it reaches the shelf.
            </p>
          </div>
          <FooterSection title="Explore" links={exploreLinks} />
          <FooterSection title="Buyer Help" links={buyerHelpLinks} />
          <FooterSection title="Seller" links={sellerLinks} />
          <FooterSection title="Platform" links={platformLinks} />
        </div>
        <div className="flex flex-col gap-2 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            &copy; {year} PixelMart. All rights reserved.
          </p>
          <p className="text-sm text-muted-foreground">
            PixelMart is a demonstration marketplace. Listings and data come from the live
            backend.
          </p>
        </div>
      </div>
    </footer>
  );
}
