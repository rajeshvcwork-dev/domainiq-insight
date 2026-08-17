import { createFileRoute, Link } from "@tanstack/react-router";
import { PageShell } from "@/components/site-chrome";
import { PricingNote } from "@/components/pricing-note";
import { LineChart, Sparkles, Coins, Target } from "lucide-react";

const TITLE = "Domain Valuation — What Is My Domain Worth? | DomainIQ AI";
const DESC = "Free AI domain valuation. Get a data-driven aftermarket price range, comparable sales, and buy/hold/sell recommendation for any domain — in under a minute.";
const URL = "https://domainiq-insight.lovable.app/domain-valuation";

const FAQS = [
  { q: "How is a domain's value calculated?", a: "DomainIQ AI weights length, TLD, keyword commercial intent, brandability, extension quality, historical reputation, backlink authority, and comparable aftermarket sales into a single price band." },
  { q: "Is a domain appraisal free?", a: "Every visitor gets one free preview appraisal. Registering unlocks the full AI valuations included with your credit pack." },
  { q: "Are AI domain valuations accurate?", a: "They are directional. Aftermarket domain prices are noisy and heavily depend on buyer motivation, so use the AI band as a negotiation anchor rather than a fixed price." },
  { q: "What makes a domain more valuable?", a: "Short length, dot-com extension, memorable brandable words, high search-volume keywords with commercial intent, and a clean reputation history." },
];

export const Route = createFileRoute("/domain-valuation")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { name: "keywords", content: "domain valuation, domain appraisal, what is my domain worth, domain value estimator, ai domain valuation, sell my domain" },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: URL },
    ],
    links: [{ rel: "canonical", href: URL }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQS.map(({ q, a }) => ({
            "@type": "Question",
            name: q,
            acceptedAnswer: { "@type": "Answer", text: a },
          })),
        }),
      },
    ],
  }),
  component: DomainValuationPage,
});

function DomainValuationPage() {
  return (
    <PageShell>
      <section className="mx-auto max-w-4xl px-6 pt-16 pb-8 text-center">
        <div className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1 text-xs text-muted-foreground">
          <Sparkles className="h-3.5 w-3.5 text-primary" /> AI domain valuation
        </div>
        <h1 className="font-display text-4xl font-semibold tracking-tight md:text-6xl">
          What is <span className="text-gradient-brand">your domain</span> actually worth?
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-muted-foreground md:text-lg">
          Skip the guesswork. DomainIQ AI blends length, TLD, keyword intent, brandability,
          reputation history, and comparable sales into an aftermarket price range — with a clear
          buy / hold / sell recommendation.
        </p>
        <Link to="/" className="mt-8 inline-flex items-center gap-2 rounded-lg bg-gradient-brand px-6 py-3 text-sm font-semibold text-primary-foreground shadow-lg hover:opacity-95">
          Value my domain →
        </Link>
        <PricingNote noun="appraisals" />
      </section>

      <section className="mx-auto max-w-5xl px-6 py-12 grid gap-4 md:grid-cols-3">
        <Card icon={<LineChart className="h-5 w-5" />} title="Aftermarket price band" body="Realistic low / mid / high value based on comparable sales and market signals." />
        <Card icon={<Target className="h-5 w-5" />} title="Buy · Hold · Sell verdict" body="Explicit recommendation with the reasoning behind it — not a black-box number." />
        <Card icon={<Coins className="h-5 w-5" />} title="Value drivers explained" body="See exactly which attributes pushed the price up or dragged it down." />
      </section>

      <section className="mx-auto max-w-3xl px-6 py-12 prose prose-invert prose-headings:font-display">
        <h2>How the DomainIQ AI valuation works</h2>
        <p>Our valuation agent scores a domain across seven weighted factors:</p>
        <ol>
          <li><strong>Length &amp; pronounceability</strong> — shorter, easier-to-say wins.</li>
          <li><strong>Extension quality</strong> — .com &gt; .co &gt; .io &gt; ccTLDs &gt; new gTLDs.</li>
          <li><strong>Keyword commercial intent</strong> — using Semrush-style volume &amp; CPC signals.</li>
          <li><strong>Brandability</strong> — is it a real word, coinable, or just a random string?</li>
          <li><strong>Historical reputation</strong> — clean past, spam past, or adult past all matter.</li>
          <li><strong>Backlink authority</strong> — legacy authority carries real dollars.</li>
          <li><strong>Comparable sales</strong> — what similar names have sold for.</li>
        </ol>

        <h2>When to sell vs hold</h2>
        <p>
          If the AI band is significantly above what you paid <em>and</em> the reputation history is
          clean, the recommendation typically leans <strong>Sell</strong>. Names in trending
          industries with rising Semrush interest often score <strong>Hold</strong>. Names with
          reputation flags almost always score <strong>Avoid</strong> at aftermarket prices.
        </p>

        <h2>FAQ</h2>
        {FAQS.map(({ q, a }) => (
          <div key={q}>
            <h3>{q}</h3>
            <p>{a}</p>
          </div>
        ))}
      </section>
    </PageShell>
  );
}

function Card({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="panel p-5">
      <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
        {icon}
      </div>
      <h3 className="text-base font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{body}</p>
    </div>
  );
}
