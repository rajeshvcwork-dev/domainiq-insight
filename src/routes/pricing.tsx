import { createFileRoute, Link } from "@tanstack/react-router";
import { PageShell } from "@/components/site-chrome";
import { CheckCircle2, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { getPublicPricing } from "@/lib/payments.functions";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing — DomainIQ AI" },
      {
        name: "description",
        content:
          "Simple one-time pricing for DomainIQ AI domain intelligence reports.",
      },
      { property: "og:title", content: "Pricing — DomainIQ AI" },
      {
        property: "og:description",
        content:
          "Simple one-time pricing for DomainIQ AI domain intelligence reports.",
      },
    ],
    links: [
      {
        rel: "canonical",
        href: "https://domainiq-insight.lovable.app/pricing",
      },
    ],
  }),
  component: PricingPage,
});

const INCLUDED = [
  "Full AI due-diligence reports",
  "7-agent analysis: registration, history, SEO, security, brand, technical, valuation",
  "Wayback Machine lifecycle timeline",
  "Ask-anything AI analyst chat per domain",
  "Aftermarket valuation range and buy/hold/avoid recommendation",
  "Search history saved to your dashboard",
  "Email support",
];

function PricingPage() {
  const [price, setPrice] = useState<number | null>(null);
  const [credits, setCredits] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadPricing() {
      try {
        const data = await getPublicPricing();

        setPrice(data.registration_fee_paise / 100);
        setCredits(data.signup_credits);
      } catch (error) {
        console.error("[Pricing] Failed to load pricing:", error);
      } finally {
        setLoading(false);
      }
    }

    loadPricing();
  }, []);

  const priceText = loading
    ? "..."
    : price !== null
      ? `₹${price.toLocaleString("en-IN", {
          minimumFractionDigits: price % 1 === 0 ? 0 : 2,
          maximumFractionDigits: 2,
        })}`
      : "—";

  const creditsText = loading
    ? "..."
    : credits !== null
      ? credits.toLocaleString("en-IN")
      : "—";

  return (
    <PageShell>
      <section className="mx-auto max-w-4xl px-6 py-16 text-center">
        <div className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1 text-xs text-muted-foreground">
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          Simple, one-time pricing
        </div>

        <h1 className="font-display text-4xl font-semibold tracking-tight md:text-5xl">
          <span className="text-gradient-brand">{priceText}</span> for{" "}
          {creditsText} domain credits
        </h1>

        <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
          One flat fee. No subscription, no auto-renewal, no hidden charges.
          Each domain you analyze consumes exactly 1 credit.
        </p>

        <div className="panel mx-auto mt-10 max-w-xl p-8 text-left">
          <div className="flex items-baseline justify-between">
            <div>
              <div className="text-sm uppercase tracking-wider text-primary">
                Registration
              </div>
              <div className="mt-1 font-display text-2xl font-semibold">
                DomainIQ AI Full Access
              </div>
            </div>

            <div className="text-right">
              <div className="font-display text-4xl font-semibold">
                {priceText}
              </div>
              <div className="text-xs text-muted-foreground">
                one-time · {creditsText} credits
              </div>
            </div>
          </div>

          <ul className="mt-6 space-y-2 text-sm">
            {INCLUDED.map((f) => (
              <li key={f} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" />
                <span>{f}</span>
              </li>
            ))}
          </ul>

          <Link
            to="/auth"
            className="mt-8 flex w-full items-center justify-center rounded-lg bg-gradient-brand px-4 py-3 text-sm font-semibold text-primary-foreground shadow-lg hover:opacity-95"
          >
            Create account &amp; pay {priceText}
          </Link>

          <p className="mt-3 text-center text-xs text-muted-foreground">
            Payments secured by Razorpay · UPI, cards, netbanking, wallets
            accepted.
          </p>
        </div>

        <div className="mt-16 grid gap-6 text-left md:grid-cols-3">
          <FAQ
            q="Is this a subscription?"
            a="No. This is a one-time payment. Nothing renews automatically."
          />

          <FAQ
            q="What does 1 credit cover?"
            a="One full domain analysis — the entire 7-agent AI report plus follow-up chat about that domain."
          />

          <FAQ
            q="Do credits expire?"
            a="No. Your credits stay in your account until you use them, subject to the applicable account and refund policies."
          />

          <FAQ
            q="Can I try before I pay?"
            a="Yes — anonymous visitors get one free preview report. Sign up and pay to unlock full access."
          />

          <FAQ
            q="What if I need more credits?"
            a="Additional credit purchases may be available from your account profile."
          />

          <FAQ
            q="Refunds?"
            a={
              <>
                See our{" "}
                <Link to="/refund" className="underline">
                  refund policy
                </Link>{" "}
                for eligibility and the refund request process.
              </>
            }
          />
        </div>
      </section>
    </PageShell>
  );
}

function FAQ({
  q,
  a,
}: {
  q: string;
  a: React.ReactNode;
}) {
  return (
    <div className="panel p-5">
      <div className="font-semibold">{q}</div>
      <div className="mt-1 text-sm text-muted-foreground">{a}</div>
    </div>
  );
}