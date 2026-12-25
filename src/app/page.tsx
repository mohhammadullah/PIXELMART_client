import { ArrowRight, BadgeCheck, Package, ShieldCheck, Sparkles, Store } from "lucide-react";

import { PressableLink } from "@/components/motion/pressable-link";
import { CategoryDiscovery } from "@/components/products/category-discovery";
import { CustomerReviews } from "@/components/products/customer-reviews";
import { ForYouRecommendations } from "@/components/products/for-you-recommendations";
import { HeroSearch } from "@/components/products/hero-search";
import { TrendingRecommendations } from "@/components/products/trending-recommendations";

const trustPoints = [
  {
    icon: BadgeCheck,
    title: "Reviewed before listing",
    description: "Products go through admin moderation before they appear in public discovery.",
  },
  {
    icon: Package,
    title: "Built for digital goods",
    description: "UI kits, templates, fonts, and tools presented with the details buyers need.",
  },
  {
    icon: ShieldCheck,
    title: "Clear checkout flow",
    description: "Orders and payments use a transparent checkout experience with order tracking.",
  },
];

const steps = [
  { step: "01", title: "Discover", description: "Browse curated categories and approved products from independent makers." },
  { step: "02", title: "Purchase", description: "Buy securely and keep your orders, downloads, and insights in one place." },
  { step: "03", title: "Create", description: "Approved sellers publish digital products and manage orders from a dedicated workspace." },
];

export default function HomePage() {
  return (
    <>
      <section className="border-b border-line bg-[linear-gradient(180deg,#f5f4ff_0%,var(--canvas)_55%,var(--canvas)_100%)]">
        <div className="page-shell grid gap-12 py-16 md:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
          <div className="reveal max-w-2xl">
            <p className="eyebrow">Independent digital marketplace</p>
            <h1 className="mt-5 text-display font-display text-balance">
              Digital products, presented with craft.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
              PixelMart is a curated marketplace for UI kits, templates, fonts, and developer
              resources. Discover approved work from independent makers, or open a storefront and
              sell your own.
            </p>
            <HeroSearch />
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <PressableLink href="/explore" className="gap-2">
                Explore products
                <ArrowRight className="size-4" aria-hidden="true" />
              </PressableLink>
              <PressableLink href="/categories" variant="outline">
                Browse categories
              </PressableLink>
              <PressableLink href="/seller/apply" variant="ghost" className="gap-2">
                <Store className="size-4" aria-hidden="true" />
                Sell on PixelMart
              </PressableLink>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-mint" aria-hidden="true" />
                Curated catalog
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
                Independent sellers
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-amber" aria-hidden="true" />
                Real order tracking
              </span>
            </div>
          </div>

          <div className="reveal lg:justify-self-end">
            <div className="relative mx-auto max-w-lg">
              <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
                <div className="flex items-center justify-between border-b border-line pb-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Marketplace</p>
                    <p className="mt-1 text-sm font-medium text-ink">Curated digital goods</p>
                  </div>
                  <span className="inline-flex items-center rounded-full bg-mint/15 px-3 py-1 text-xs font-semibold text-ink">
                    Live catalog
                  </span>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-line bg-violet-soft/60 p-4">
                    <p className="text-xs font-medium text-muted-foreground">UI Kits</p>
                    <p className="mt-3 font-display text-xl text-ink">Interface systems</p>
                    <div className="mt-4 flex gap-1.5" aria-hidden="true">
                      <span className="h-2 w-10 rounded-full bg-primary/35" />
                      <span className="h-2 w-6 rounded-full bg-line" />
                      <span className="h-2 w-8 rounded-full bg-mint/45" />
                    </div>
                  </div>
                  <div className="rounded-xl border border-line bg-muted-surface/70 p-4">
                    <p className="text-xs font-medium text-muted-foreground">Templates</p>
                    <p className="mt-3 font-display text-xl text-ink">Ready to ship</p>
                    <div className="mt-4 space-y-2" aria-hidden="true">
                      <div className="h-2 w-full rounded-full bg-line" />
                      <div className="h-2 w-4/5 rounded-full bg-line" />
                      <div className="h-2 w-2/3 rounded-full bg-primary/20" />
                    </div>
                  </div>
                  <div className="rounded-xl border border-line bg-muted-surface/70 p-4">
                    <p className="text-xs font-medium text-muted-foreground">Fonts &amp; type</p>
                    <p className="mt-3 font-display text-2xl text-ink">Aa</p>
                    <p className="mt-2 text-xs text-muted-foreground">Type foundry releases</p>
                  </div>
                  <div className="rounded-xl border border-line bg-amber/10 p-4">
                    <p className="text-xs font-medium text-muted-foreground">Developer tools</p>
                    <p className="mt-3 font-display text-xl text-ink">Build faster</p>
                    <p className="mt-2 text-xs text-muted-foreground">Utilities &amp; starters</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Why PixelMart" className="border-b border-line bg-surface">
        <div className="page-shell grid gap-6 py-8 md:grid-cols-3 md:py-10">
          {trustPoints.map((point) => {
            const Icon = point.icon;
            return (
              <div key={point.title} className="flex gap-4">
                <div className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-violet-soft text-primary">
                  <Icon className="size-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-ink">{point.title}</h2>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{point.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="page-shell py-14 md:py-20">
        <ForYouRecommendations variant="home" limit={6} />
      </div>

      <div className="border-t border-line bg-surface/50">
        <div className="page-shell py-14 md:py-20">
          <TrendingRecommendations limit={6} />
        </div>
      </div>

      <div className="border-t border-line">
        <div className="page-shell py-14 md:py-20">
          <CategoryDiscovery limit={6} />
        </div>
      </div>

      <section aria-labelledby="how-it-works" className="border-t border-line bg-surface">
        <div className="page-shell py-14 md:py-20">
          <div className="max-w-2xl">
            <p className="eyebrow">How it works</p>
            <h2 id="how-it-works" className="mt-3 text-title">A marketplace built for real digital work</h2>
            <p className="mt-4 text-muted-foreground">
              PixelMart connects buyers with independent makers through a simple, reviewed catalog.
            </p>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {steps.map((item) => (
              <div key={item.step} className="rounded-2xl border border-line bg-canvas p-6">
                <p className="text-xs font-semibold tracking-[0.18em] text-primary">{item.step}</p>
                <h3 className="mt-4 text-xl text-ink">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="customer-reviews" className="border-t border-line bg-surface/50">
        <div className="page-shell py-14 md:py-20">
          <div className="max-w-2xl">
            <p className="eyebrow">Customer reviews</p>
            <h2 id="customer-reviews" className="mt-3 text-title">Feedback from verified purchases</h2>
            <p className="mt-4 text-muted-foreground">
              Every published review comes from a buyer with a confirmed paid order for that product.
            </p>
          </div>
          <CustomerReviews />
        </div>
      </section>

      <section className="border-t border-line bg-ink text-canvas">
        <div className="page-shell grid gap-8 py-14 md:grid-cols-[1fr_auto] md:items-end md:py-16">
          <div>
            <p className="inline-flex items-center gap-2 text-sm font-semibold text-mint">
              <Sparkles className="size-4" aria-hidden="true" />
              For independent makers
            </p>
            <h2 className="mt-3 max-w-xl font-display text-3xl sm:text-4xl">
              Turn your digital craft into a storefront.
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-canvas/75">
              Apply as a seller, get reviewed by admins, and publish products to a marketplace built
              for quality digital goods.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <PressableLink href="/seller/apply" variant="outline" className="border-canvas/30 bg-transparent text-canvas hover:bg-canvas/10">
              Apply to sell
            </PressableLink>
            <PressableLink href="/explore" variant="ghost" className="text-canvas/80 hover:bg-canvas/10 hover:text-canvas">
              Browse catalog
            </PressableLink>
          </div>
        </div>
      </section>
    </>
  );
}
