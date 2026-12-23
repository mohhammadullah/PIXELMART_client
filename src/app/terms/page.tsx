import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms & Conditions — PixelMart",
  description: "Terms for using the PixelMart demo digital marketplace.",
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-line py-8">
      <h2 className="text-xl font-semibold text-ink">{title}</h2>
      <div className="mt-4 space-y-4 text-sm leading-relaxed text-muted-foreground">{children}</div>
    </section>
  );
}

export default function TermsPage() {
  return (
    <div className="page-shell py-16">
      <header className="max-w-3xl">
        <p className="eyebrow">Legal</p>
        <h1 className="mt-4 text-title">Terms &amp; Conditions</h1>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          These Terms govern use of PixelMart, an academic/demo digital marketplace project. By using
          the site, you agree to these Terms. They are written for project clarity and are not a
          substitute for professional legal advice.
        </p>
        <p className="mt-3 text-sm text-muted-foreground">Last updated: December 23, 2026</p>
      </header>

      <div className="mt-10 max-w-3xl">
        <Section title="1. Accounts and responsibilities">
          <p>
            You are responsible for the accuracy of your account information and for activity performed
            through your account. You must not share access in a way that bypasses security or misuse
            the platform.
          </p>
        </Section>

        <Section title="2. Roles (Buyer, Seller, Admin)">
          <p>
            PixelMart uses role-based access: <strong className="text-ink">Buyer</strong> (browse,
            purchase, review, download owned purchases), <strong className="text-ink">Seller</strong>{" "}
            (list and manage approved digital products after approval), and{" "}
            <strong className="text-ink">Admin</strong> (moderate users, applications, products, and
            platform operations). Access is limited by role and ownership checks.
          </p>
        </Section>

        <Section title="3. Seller application and moderation">
          <p>
            Buyers may apply to become sellers. Applications are reviewed by an administrator and may be
            approved or rejected. PixelMart may require moderation before seller products are publicly
            listed.
          </p>
        </Section>

        <Section title="4. Product listings and intellectual property">
          <p>
            Sellers are responsible for ensuring they have the rights to sell and distribute uploaded
            digital products, previews, descriptions, and related materials. Do not upload content that
            infringes intellectual-property rights or violates applicable rules.
          </p>
        </Section>

        <Section title="5. Digital purchases and downloads">
          <p>
            Digital products are delivered through authorized account downloads. A buyer may download a
            purchased product only when authenticated and when order/payment/ownership checks pass.
            Unauthorized sharing, resale, or redistribution of purchased files may be prohibited by the
            seller&apos;s license and these Terms.
          </p>
        </Section>

        <Section title="6. Refunds and support">
          <p>
            PixelMart is a demo/academic marketplace. No guaranteed refund entitlement is promised by
            these Terms. Refund or support requests, if any, are handled case-by-case through the
            project support channel and depend on the nature of the issue and available project records.
          </p>
        </Section>

        <Section title="7. Reviews and prohibited misuse">
          <p>
            Reviews should be honest and based on real experience. You must not submit abusive,
            fraudulent, or misleading content; attempt to bypass access controls; manipulate orders or
            payments; upload malicious files; or interfere with the service.
          </p>
        </Section>

        <Section title="8. Platform commission">
          <p>
            For marketplace sales, PixelMart applies a platform commission of{" "}
            <strong className="text-ink">10%</strong> and a seller share of{" "}
            <strong className="text-ink">90%</strong> (as implemented in the application&apos;s order
            calculations).
          </p>
        </Section>

        <Section title="9. Payments (Stripe TEST MODE)">
          <p>
            Payment flows use Stripe in <strong className="text-ink">TEST MODE</strong> for this demo.
            No real-money production payment processing is claimed. Test card numbers and test checkout
            sessions are used for demonstration only.
          </p>
        </Section>

        <Section title="10. Account suspension and termination">
          <p>
            PixelMart may restrict, suspend, or block accounts that violate these Terms, pose security
            risks, or abuse marketplace features. Administrators may also moderate listings and
            applications to protect the platform.
          </p>
        </Section>

        <Section title="11. Limitation of liability">
          <p>
            PixelMart is provided as an academic/demo project &quot;as is&quot; without warranties. To
            the extent permitted by applicable law, the project owner/contributors are not liable for
            indirect, incidental, or consequential damages arising from use of the demo service.
          </p>
        </Section>

        <Section title="12. Contact / support">
          <p>
            For support or questions about these Terms, use the project&apos;s GitHub repository issue
            tracker or the course/project submission channel provided by the project owner. No separate
            company address or phone number is published for this demo.
          </p>
          <p>
            Related: <Link href="/privacy-policy" className="text-primary underline underline-offset-4">Privacy Policy</Link>
          </p>
        </Section>
      </div>
    </div>
  );
}
