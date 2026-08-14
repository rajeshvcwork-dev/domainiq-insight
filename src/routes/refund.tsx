import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/site-chrome";

export const Route = createFileRoute("/refund")({
  head: () => ({
    meta: [
      { title: "Refund Policy — DomainIQ AI" },
      {
        name: "description",
        content:
          "Refund eligibility and process for DomainIQ AI.",
      },
      { property: "og:title", content: "Refund Policy — DomainIQ AI" },
      {
        property: "og:description",
        content:
          "Refund eligibility and process for DomainIQ AI.",
      },
    ],
    links: [
      {
        rel: "canonical",
        href: "https://domainiq-insight.lovable.app/refund",
      },
    ],
  }),
  component: RefundPage,
});

function RefundPage() {
  return (
    <PageShell>
      <article className="mx-auto max-w-3xl px-6 py-12 prose prose-invert prose-headings:font-display [&>h2]:mt-10 [&>h2]:border-t [&>h2]:border-border/60 [&>h2]:pt-8 [&>li]:leading-relaxed [&>ul]:space-y-2 [&>ol]:space-y-2">
        <h1>Refund Policy</h1>

        <p className="text-sm text-muted-foreground">
          Last updated: 14 August 2026
        </p>

        <p>
          We want you to be happy with DomainIQ AI. This policy explains when
          a refund may be available and how to request one.
        </p>

        <h2>1. Refund Eligibility</h2>

        <p>
          Refund eligibility is determined based on your account activity,
          credits consumed, the time elapsed since payment, and the applicable
          terms of this policy.
        </p>

        <p>
          A full refund may generally be available when fewer than 2 credits
          have been consumed and the refund request is submitted within
          <strong> 7 days</strong> of the payment date.
        </p>

        <h2>2. Situations Outside Standard Eligibility</h2>

        <p>
          A refund request may fall outside the standard eligibility criteria
          if credits have been consumed, the applicable refund period has
          elapsed, or another condition of this policy has not been satisfied.
        </p>

        <p>
          Customers may still submit such requests for review as a special
          case. These requests are not automatically rejected. Our team will
          review the circumstances and communicate the outcome to the
          customer.
        </p>

        <h2>3. Service Failures</h2>

        <p>
          If a paid analysis fails to generate a report due to a fault on our
          side, we will automatically re-credit the affected credits to your
          account.
        </p>

        <p>
          If a systemic service outage prevents you from using purchased
          credits for more than 72 continuous hours, you may contact us to
          request a review for an appropriate refund or other resolution.
        </p>

        <h2>4. How to Request a Refund</h2>

        <ol>
          <li>
            Sign in to your DomainIQ AI account.
          </li>
          <li>
            Open your <strong>Profile</strong> page.
          </li>
          <li>
            Select <strong>Request Refund</strong>.
          </li>
          <li>
            The system will check your account against the standard refund
            eligibility conditions.
          </li>
          <li>
            If your request satisfies the standard policy, you will see a
            confirmation that your request has been accepted.
          </li>
          <li>
            If your request falls outside the standard policy, you may still
            submit it as a special-case request. You will be informed that the
            request requires review by our team, and we will get back to you
            with the outcome.
          </li>
        </ol>

        <h2>5. Refund Processing</h2>

        <p>
          Once a refund request is approved, the refund will be processed to
          the original payment method, subject to the applicable payment
          provider and banking timelines.
        </p>

        <p>
          Customers will receive appropriate confirmation when the refund has
          been approved and processed.
        </p>

        <h2>6. Account Status During Refund Processing</h2>

        <p>
          Submitting a refund request does not by itself mean that the account
          has been suspended.
        </p>

        <p>
          If a refund is approved and processed, the account may be suspended
          and any remaining credits may be adjusted in accordance with the
          refund decision and applicable account policies.
        </p>

        <h2>7. Chargebacks</h2>

        <p>
          Please contact us before initiating a chargeback with your bank.
          We will make reasonable efforts to resolve payment or refund issues
          directly and as quickly as possible.
        </p>
      </article>
    </PageShell>
  );
}
