import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/site-chrome";

export const Route = createFileRoute("/refund")({
  head: () => ({
    meta: [
      { title: "Refund Policy — DomainIQ AI" },
      { name: "description", content: "Refund eligibility and process for DomainIQ AI registration and credits." },
      { property: "og:title", content: "Refund Policy — DomainIQ AI" },
      { property: "og:description", content: "Refund eligibility and process for DomainIQ AI." },
    ],
    links: [{ rel: "canonical", href: "https://domainiq-insight.lovable.app/refund" }],
  }),
  component: RefundPage,
});

function RefundPage() {
  return (
    <PageShell>
      <article className="mx-auto max-w-3xl px-6 py-12 prose prose-invert prose-headings:font-display [&>h2]:mt-10 [&>h2]:border-t [&>h2]:border-border/60 [&>h2]:pt-8 [&>li]:leading-relaxed [&>ul]:space-y-2 [&>ol]:space-y-2">
        <h1>Refund Policy</h1>
        <p className="text-sm text-muted-foreground">Last updated: 24 July 2026</p>

        <p>
          We want you to be happy with DomainIQ AI. This policy explains when a refund is available.
        </p>

        <h2>1. Registration Fee (₹199)</h2>
        <p>
          The one-time ₹199 registration fee unlocks 500 analysis credits. If you have consumed
          <strong> fewer than 2 credits</strong> and request a refund within{" "}
          <strong>7 days</strong> of payment, we will issue a full refund of ₹199 to your original
          payment method.
        </p>

        <h2>2. Non-Refundable Situations</h2>
        <ul>
          <li>Two or more credits have been consumed.</li>
          <li>The request is made more than 7 days after payment.</li>
          <li>If two credits have been consumed and the refund request is made after 7 days, no refund will be issued.</li>
          <li>The account was suspended or terminated for a breach of our Terms.</li>
        </ul>

        <h2>3. Service Failures</h2>
        <p>
          If a paid analysis fails to generate a report due to a fault on our side, we automatically
          re-credit your account. If a systemic outage prevents you from using purchased credits for
          more than 72 continuous hours, contact us for a pro-rata refund.
        </p>

        <h2>4. How to Request a Refund</h2>
        <ol>
          <li>Email us via the <a href="/contact">contact page</a> from your registered email.</li>
          <li>Include your Razorpay Payment ID (visible on the receipt email).</li>
          <li>Briefly describe the reason for the refund.</li>
        </ol>
        <p>
          Approved refunds are processed within <strong>5–7 business days</strong> and typically
          appear in your account within <strong>7–10 business days</strong>, depending on your bank.
        </p>

        <h2>5. Chargebacks</h2>
        <p>
          Please contact us before initiating a chargeback with your bank — we can almost always
          resolve issues faster directly.
        </p>
      </article>
    </PageShell>
  );
}
