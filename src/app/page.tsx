import { PressableLink } from "@/components/motion/pressable-link";
import { CategoryDiscovery } from "@/components/products/category-discovery";
import { ForYouRecommendations } from "@/components/products/for-you-recommendations";
import { TrendingRecommendations } from "@/components/products/trending-recommendations";

export default function HomePage() {
  return (
    <>
      <section className="page-shell grid gap-10 py-16 md:grid-cols-[1.15fr_0.85fr] md:items-center md:py-20">
        <div className="reveal">
          <p className="eyebrow">Independent digital marketplace</p>
          <h1 className="mt-5 text-display font-display">
            Digital craft deserves a better shelf.
          </h1>
          <p className="measure mt-6 text-lg text-muted-foreground">
            PixelMart is a curated marketplace for independent makers — UI kits, templates,
            type, and guides. Every approved listing is reviewed before it reaches the shelf.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <PressableLink href="/explore">Explore the catalog</PressableLink>
            <PressableLink href="#categories" variant="outline">
              Browse categories
            </PressableLink>
            <PressableLink href="/seller/apply" variant="ghost">
              Become a seller
            </PressableLink>
          </div>
        </div>

        <div
          aria-hidden="true"
          className="reveal relative hidden aspect-square max-w-md justify-self-end md:grid grid-cols-2 gap-3"
        >
          <div className="flex flex-col justify-between rounded-lg border border-line bg-violet-soft p-4">
            <span className="h-2 w-10 rounded-sm bg-primary/40" />
            <span className="font-display text-2xl text-ink">UI</span>
          </div>
          <div className="mt-10 flex flex-col justify-between rounded-lg border border-line bg-surface p-4">
            <div className="grid grid-cols-3 gap-1.5">
              <span className="h-2 rounded-sm bg-line" />
              <span className="h-2 rounded-sm bg-line" />
              <span className="h-2 rounded-sm bg-mint/50" />
            </div>
            <span className="h-12 rounded-md bg-muted-surface" />
          </div>
          <div className="-mt-10 flex flex-col justify-between rounded-lg border border-line bg-surface p-4">
            <span className="h-12 rounded-md bg-muted-surface" />
            <div className="grid grid-cols-3 gap-1.5">
              <span className="h-2 rounded-sm bg-primary/30" />
              <span className="h-2 rounded-sm bg-line" />
              <span className="h-2 rounded-sm bg-line" />
            </div>
          </div>
          <div className="flex flex-col justify-between rounded-lg border border-line bg-mint/20 p-4">
            <span className="h-2 w-8 rounded-sm bg-mint/70" />
            <span className="font-display text-2xl text-ink">Aa</span>
          </div>
        </div>
      </section>

      <section id="recommended" className="scroll-mt-20 border-t border-line">
        <div className="page-shell py-14 md:py-20">
          <ForYouRecommendations variant="home" limit={6} />
        </div>
      </section>

      <section id="trending" className="scroll-mt-20 border-t border-line bg-surface/60">
        <div className="page-shell py-14 md:py-20">
          <TrendingRecommendations limit={6} />
        </div>
      </section>

      <section id="categories" className="scroll-mt-20 border-t border-line">
        <div className="page-shell py-14 md:py-20">
          <CategoryDiscovery limit={6} />
        </div>
      </section>

      <section className="border-t border-line bg-ink text-canvas">
        <div className="page-shell flex flex-col gap-6 py-12 md:flex-row md:items-center md:justify-between md:py-16">
          <div>
            <p className="text-sm font-semibold text-mint">Sell your digital work</p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl">
              Apply for a seller storefront
            </h2>
            <p className="mt-2 max-w-xl text-sm text-canvas/75">
              Submit your studio details for admin review. Approved sellers can publish
              digital products and submit listings for moderation.
            </p>
          </div>
          <PressableLink href="/seller/apply" variant="outline">
            Start an application
          </PressableLink>
        </div>
      </section>
    </>
  );
}
