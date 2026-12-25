import Link from "next/link";

import { PressableLink } from "@/components/motion/pressable-link";

export const metadata = {
  title: "About PixelMart",
  description: "How PixelMart connects independent digital creators with buyers.",
};

export default function AboutPage() {
  return (
    <div className="page-shell py-16">
      <p className="eyebrow">About PixelMart</p>
      <h1 className="mt-3 text-title">A marketplace built for independent digital work</h1>
      <p className="measure mt-5 text-base leading-relaxed text-muted-foreground">
        PixelMart is a multi-vendor marketplace where creators publish original digital goods —
        UI kits, templates, icons, type resources, developer starters, and guides — and buyers
        discover, purchase, and securely download them.
      </p>

      <div className="mt-12 grid gap-6 md:grid-cols-3">
        <section className="rounded-xl border border-line bg-surface p-6">
          <h2 className="font-display text-xl text-ink">Reviewed before listing</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Sellers submit their work for moderation. Only approved products appear in the public
            catalog, and rejection reasons are shared back with the seller.
          </p>
        </section>
        <section className="rounded-xl border border-line bg-surface p-6">
          <h2 className="font-display text-xl text-ink">Private delivery</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Paid deliverables are stored in private object storage and served only to the verified
            buyer through ownership-checked download endpoints.
          </p>
        </section>
        <section className="rounded-xl border border-line bg-surface p-6">
          <h2 className="font-display text-xl text-ink">Transparent earnings</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Verified paid orders split 90% to the seller and 10% to the platform, with dashboards
            built from real database records rather than placeholder numbers.
          </p>
        </section>
      </div>

      <section className="mt-14 max-w-3xl">
        <h2 className="font-display text-2xl text-ink">How the marketplace works</h2>
        <ol className="mt-6 space-y-4 text-sm leading-relaxed text-muted-foreground">
          <li>
            <strong className="text-ink">1. Discover:</strong> Search and filter approved products
            by category, price, rating, file type, and popularity on the Explore page.
          </li>
          <li>
            <strong className="text-ink">2. Purchase:</strong> Checkout is handled by the Express
            backend using Stripe in test mode. Order totals are computed from persisted records.
          </li>
          <li>
            <strong className="text-ink">3. Download &amp; review:</strong> Buyers download their
            purchased files from their order details and may submit one verified review per purchase.
          </li>
          <li>
            <strong className="text-ink">4. Publish:</strong> Buyers can apply to become sellers;
            approved sellers manage their own listings, orders, and analytics.
          </li>
        </ol>
      </section>

      <div className="mt-12 flex flex-wrap gap-3">
        <PressableLink href="/explore">Explore products</PressableLink>
        <PressableLink href="/seller/apply" variant="outline">
          Become a seller
        </PressableLink>
        <Link
          href="/contact"
          className="inline-flex min-h-10 items-center px-2 text-sm font-medium text-ink underline underline-offset-4"
        >
          Contact us
        </Link>
      </div>
    </div>
  );
}
