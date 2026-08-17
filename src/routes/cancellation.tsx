import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/site-chrome";

export const Route = createFileRoute("/cancellation")({
  head: () => ({
    meta: [
      { title: "Cancellation Policy — DomainIQ AI" },
      { name: "description", content: "How to cancel your DomainIQ AI account and stop future charges." },
      { property: "og:title", content: "Cancellation Policy — DomainIQ AI" },
      { property: "og:description", content: "How to cancel your DomainIQ AI account." },
    ],
    links: [{ rel: "canonical", href: "https://domainiq-insight.lovable.app/cancellation" }],
  }),
  component: CancellationPage,
});

function CancellationPage() {
  return (
    <PageShell>
      <article className="mx-auto max-w-3xl px-6 py-12 prose prose-invert prose-headings:font-display [&>h2]:mt-10 [&>h2]:border-t [&>h2]:border-border/60 [&>h2]:pt-8 [&>li]:leading-relaxed [&>ul]:space-y-2 [&>ol]:space-y-2">
        <h1>Cancellation Policy</h1>
        <p className="text-sm text-muted-foreground">Last updated: 24 July 2026</p>

        <h2>1. One-Time Purchase</h2>
        <p>
          DomainIQ AI currently operates on a <strong>one-time purchase</strong> model — a single
          registration payment for a fixed pack of credits, at the price shown on our pricing page.
          There is no auto-renewing subscription, so no recurring charge to cancel.
        </p>

        <h2>2. Closing Your Account</h2>
        <p>
          You can close your account at any time from the <strong>Account</strong> page. Closing an
          account:
        </p>
        <ul>
          <li>Immediately signs you out and disables login.</li>
          <li>Removes personal data within 30 days (see our <a href="/privacy">Privacy Policy</a>).</li>
          <li>Forfeits any unused credits, unless a refund applies under our <a href="/refund">Refund Policy</a>.</li>
        </ul>

        <h2>3. Cancelling an In-Flight Order</h2>
        <p>
          If your payment has been debited but no credits were awarded (e.g. due to a webhook
          delay), our system reconciles automatically within a few hours. If credits are not
          awarded after 24 hours, contact us via the <a href="/contact">contact page</a> with your
          Razorpay Payment ID and we will either complete or refund the transaction.
        </p>

        <h2>4. Future Subscription Plans</h2>
        <p>
          If we introduce recurring plans in the future, you will be able to cancel them from the
          Account page. Cancellations take effect at the end of the current billing period; no
          partial refunds are issued for unused time within a billing period.
        </p>
      </article>
    </PageShell>
  );
}
