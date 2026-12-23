import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function CheckoutSuccessPage() {
  return (
    <div className="page-shell py-16">
      <div className="mx-auto max-w-2xl">
        <p className="eyebrow">Checkout return</p>
        <h1 className="mt-4 text-title">Checkout completed</h1>
        <Card className="mt-8 border-2 border-line">
          <CardHeader>
            <CardTitle>Confirm your order status</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              If your Stripe checkout was completed, your order status will update after server
              confirmation. Open My Orders to see the confirmed payment and order details.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild>
                <Link href="/buyer/orders">View my orders</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/explore">Continue shopping</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
