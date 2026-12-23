import Link from "next/link";

import { Logo } from "@/components/brand/logo";

type FooterLinkItem = {
  label: string;
  href: string;
  external?: boolean;
};

const exploreLinks: FooterLinkItem[] = [
  { label: "All products", href: "/explore" },
  { label: "Categories", href: "/categories" },
  { label: "AI Assistant", href: "/assistant" },
];

const accountLinks: FooterLinkItem[] = [
  { label: "Sign in", href: "/sign-in" },
  { label: "Create account", href: "/sign-up" },
  { label: "My account", href: "/account" },
  { label: "Cart", href: "/cart" },
  { label: "My orders", href: "/buyer/orders" },
];

const sellerLinks: FooterLinkItem[] = [
  { label: "Become a seller", href: "/seller/apply" },
  { label: "Seller workspace", href: "/seller" },
  { label: "Seller orders", href: "/seller/orders" },
];

const platformLinks: FooterLinkItem[] = [
  { label: "Design system", href: "/design-system" },
];

const legalLinks: FooterLinkItem[] = [
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Terms & Conditions", href: "/terms" },
];

function FooterLink({ label, href, external }: FooterLinkItem) {
  if (external || href.startsWith("http")) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className="text-sm text-muted-foreground transition-colors hover:text-ink">
        {label}
      </a>
    );
  }
  return (
    <Link href={href} className="text-sm text-muted-foreground transition-colors hover:text-ink">
      {label}
    </Link>
  );
}

function FooterSection({ title, links }: { title: string; links: FooterLinkItem[] }) {
  return (
    <nav aria-label={title}>
      <h2 className="text-sm font-semibold text-ink">{title}</h2>
      <ul className="mt-4 flex flex-col gap-3">
        {links.map((link) => (
          <li key={`${link.href}-${link.label}`}>
            <FooterLink {...link} />
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line bg-surface">
      <div className="page-shell py-12 md:py-16">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_2fr]">
          <div className="max-w-sm">
            <Logo />
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              A curated marketplace for independent digital makers. Discover approved UI kits,
              templates, fonts, and tools — or build a storefront of your own.
            </p>
            <div className="mt-6 inline-flex items-center rounded-full border border-line bg-canvas px-3 py-1.5 text-xs font-medium text-muted-foreground">
              Payments currently run in Stripe test mode
            </div>
          </div>

          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <FooterSection title="Marketplace" links={exploreLinks} />
            <FooterSection title="Account" links={accountLinks} />
            <FooterSection title="Sellers" links={sellerLinks} />
            <div className="grid gap-8">
              <FooterSection title="Platform" links={platformLinks} />
              <FooterSection title="Legal" links={legalLinks} />
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            &copy; {year} PixelMart. All rights reserved.
          </p>
          <p className="text-sm text-muted-foreground">
            Built for independent digital creators and buyers.
          </p>
        </div>
      </div>
    </footer>
  );
}
