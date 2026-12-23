import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function CheckoutCancelPage() {
  return (
    <div className="page-shell py-16">
      <div className="mx-auto max-w-2xl">
        <p className="eyebrow">Checkout return</p>
        <h1 className="mt-4 text-title">Checkout cancelled</h1>
        <Card className="mt-8 border-2 border-line">
          <CardHeader>
            <CardTitle>No confirmed payment</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              If you cancelled before completing Stripe checkout, no payment was captured. You can
              return to your cart or orders to continue when ready.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild>
                <Link href="/cart">Back to cart</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/buyer/orders">View my orders</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
