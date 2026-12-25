import Link from "next/link";

import { PressableLink } from "@/components/motion/pressable-link";

export const metadata = {
  title: "Contact PixelMart",
  description: "Support and contact information for the PixelMart marketplace.",
};

export default function ContactPage() {
  return (
    <div className="page-shell py-16">
      <p className="eyebrow">Contact</p>
      <h1 className="mt-3 text-title">Get help with your PixelMart account</h1>
      <p className="measure mt-5 text-base leading-relaxed text-muted-foreground">
        This deployment does not publish an unverified support inbox or phone number. Use the
        channels below for account, order, and seller questions.
      </p>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-line bg-surface p-6">
          <h2 className="font-display text-xl text-ink">Orders &amp; purchases</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Sign in to view order status, payment confirmation, and private downloads in your
            order history. Checkout payments are processed by Stripe in test mode.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <PressableLink href="/buyer/orders" variant="outline">
              My orders
            </PressableLink>
            <Link href="/checkout/cancel" className="inline-flex min-h-10 items-center text-sm text-ink underline underline-offset-4">
              Payment cancelled help
            </Link>
          </div>
        </section>

        <section className="rounded-xl border border-line bg-surface p-6">
          <h2 className="font-display text-xl text-ink">Selling &amp; moderation</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Seller applications and product moderation decisions are handled inside the workspace
            and admin console. Rejection reasons are shown to the owning seller.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <PressableLink href="/seller/apply" variant="outline">
              Become a seller
            </PressableLink>
            <PressableLink href="/assistant" variant="ghost">
              Ask the AI Assistant
            </PressableLink>
          </div>
        </section>
      </div>

      <div className="mt-10 flex flex-wrap gap-4 text-sm text-muted-foreground">
        <Link href="/about" className="underline underline-offset-4 hover:text-ink">About PixelMart</Link>
        <Link href="/privacy-policy" className="underline underline-offset-4 hover:text-ink">Privacy Policy</Link>
        <Link href="/terms" className="underline underline-offset-4 hover:text-ink">Terms &amp; Conditions</Link>
      </div>
    </div>
  );
}
