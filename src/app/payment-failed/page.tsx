import { PressableLink } from "@/components/motion/pressable-link";

export const metadata = {
  title: "Payment Failed — PixelMart",
  description: "Information about an unsuccessful PixelMart checkout.",
};

export default function PaymentFailedPage() {
  return (
    <div className="page-shell py-16">
      <div className="mx-auto max-w-lg rounded-2xl border border-line bg-surface p-8">
        <p className="eyebrow">Payment status</p>
        <h1 className="mt-3 text-title">Payment did not complete</h1>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          No product access is granted for an unpaid order. Your order status is confirmed only by
          verified Stripe webhook records from the server — this page never marks an order as paid.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          You can retry from your cart or review your confirmed orders. If a charge was attempted in
          Stripe test mode, contact your payment provider for test transaction details.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <PressableLink href="/cart">Back to cart</PressableLink>
          <PressableLink href="/buyer/orders" variant="outline">
            View my orders
          </PressableLink>
        </div>
      </div>
    </div>
  );
}
