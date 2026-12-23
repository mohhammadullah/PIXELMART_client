import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy — PixelMart",
  description: "How PixelMart handles account, purchase, upload, and AI-related data in this demo marketplace.",
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-line py-8">
      <h2 className="text-xl font-semibold text-ink">{title}</h2>
      <div className="mt-4 space-y-4 text-sm leading-relaxed text-muted-foreground">{children}</div>
    </section>
  );
}

export default function PrivacyPolicyPage() {
  return (
    <div className="page-shell py-16">
      <header className="max-w-3xl">
        <p className="eyebrow">Legal</p>
        <h1 className="mt-4 text-title">Privacy Policy</h1>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          This Privacy Policy explains how PixelMart handles information in this academic/demo
          digital marketplace. It is provided for project transparency and is not a claim of
          production-grade legal certification or regulatory compliance.
        </p>
        <p className="mt-3 text-sm text-muted-foreground">Last updated: December 23, 2026</p>
      </header>

      <div className="mt-10 max-w-3xl">
        <Section title="1. Information collected during registration">
          <p>
            When you create an account, we collect the information you provide, such as your name,
            email address, and sign-in credentials handled through the authentication system. If you
            use Google sign-in (when enabled), Google provides account identity information needed to
            authenticate you.
          </p>
        </Section>

        <Section title="2. Profile and marketplace activity data">
          <p>
            We store profile information you choose to provide (such as display name/avatar) and
            marketplace activity needed to operate the service, including seller applications, product
            listings, reviews, wishlist items, dashboard activity, and moderation actions.
          </p>
        </Section>

        <Section title="3. Purchases and order information">
          <p>
            When a buyer places an order, PixelMart stores order details such as buyer/seller/product
            references, order status, amounts, timestamps, and payment-related identifiers needed to
            verify the purchase and provide access to purchased digital products.
          </p>
        </Section>

        <Section title="4. Payments (Stripe TEST MODE)">
          <p>
            Payments are processed through Stripe in <strong className="text-ink">TEST MODE</strong> for
            this demo project. PixelMart does not store full card numbers. Stripe handles payment card
            data according to its own systems and policies; PixelMart receives payment status and
            identifiers needed to confirm test transactions.
          </p>
        </Section>

        <Section title="5. Uploaded digital products and private file storage">
          <p>
            Sellers may upload digital product files and previews. Uploaded files are stored as private
            files (not as public database blobs) and are intended to be accessible only through
            authorized application checks. Buyers can download purchased digital products only when
            ownership and paid-order checks pass.
          </p>
        </Section>

        <Section title="6. AI recommendation and assistant data">
          <p>
            PixelMart may use AI features for product recommendations or assistant responses. To provide
            these features, relevant marketplace context (such as product/catalog information and your
            request text) may be processed by the configured AI provider. Do not submit sensitive
            personal information in AI prompts. AI responses are provided for convenience and may be
            incomplete or inaccurate.
          </p>
        </Section>

        <Section title="7. Cookies, authentication sessions, and security">
          <p>
            PixelMart uses cookies/session tokens to keep you signed in and protect authenticated
            actions. Role-based access controls (Buyer, Seller, Admin) and ownership checks are used to
            limit access to protected resources. No system can be guaranteed perfectly secure,
            especially in a demo environment.
          </p>
        </Section>

        <Section title="8. Data retention and account-related requests">
          <p>
            Data is retained as needed to operate marketplace features, maintain order records, and
            support security/moderation. Because this is an academic/demo project, data retention and
            deletion processes may be handled manually. For account or data requests, use the project
            support contact below.
          </p>
        </Section>

        <Section title="9. Contact / support">
          <p>
            For privacy or account-related questions, use the project&apos;s GitHub repository issue
            tracker or the course/project submission channel provided by the project owner. No separate
            company address or phone number is published for this demo.
          </p>
          <p>
            Related: <Link href="/terms" className="text-primary underline underline-offset-4">Terms &amp; Conditions</Link>
          </p>
        </Section>
      </div>
    </div>
  );
}
