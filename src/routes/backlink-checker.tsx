import { createFileRoute, Link } from "@tanstack/react-router";
import { PageShell } from "@/components/site-chrome";
import { PricingNote } from "@/components/pricing-note";
import { Link2, ShieldCheck, TrendingUp } from "lucide-react";

const TITLE = "Backlink Checker — Analyze Any Domain's Backlink Profile | DomainIQ AI";
const DESC = "Free backlink checker. See referring domains, authority signals, anchor patterns, and toxic-link risk for any domain — with AI-generated insights.";
const URL = "https://domainiq-insight.lovable.app/backlink-checker";

const FAQS = [
  { q: "How do I check backlinks for free?", a: "Enter any domain on DomainIQ AI. Your first preview is free; registering unlocks the full backlink-inclusive reports included with your credit pack." },
  { q: "What is a good backlink profile?", a: "One with a healthy mix of authoritative referring domains, natural anchor-text distribution, and few toxic or link-farm sources." },
  { q: "Do backlinks still matter for SEO in 2026?", a: "Yes. Search engines still weight authority signals derived from referring domains — but quality has overtaken raw quantity." },
  { q: "How do I spot toxic backlinks?", a: "DomainIQ AI flags link farms, PBN patterns, adult / gambling neighborhoods, and unnaturally spiky anchor-text profiles in the security agent." },
];

export const Route = createFileRoute("/backlink-checker")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { name: "keywords", content: "backlink checker, backlink analyzer, check backlinks, referring domains, toxic backlink checker, backlink audit" },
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
  component: BacklinkCheckerPage,
});

function BacklinkCheckerPage() {
  return (
    <PageShell>
      <section className="mx-auto max-w-4xl px-6 pt-16 pb-8 text-center">
        <div className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1 text-xs text-muted-foreground">
          <Link2 className="h-3.5 w-3.5 text-primary" /> Backlink checker
        </div>
        <h1 className="font-display text-4xl font-semibold tracking-tight md:text-6xl">
          Backlink checker with an <span className="text-gradient-brand">AI verdict</span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-muted-foreground md:text-lg">
          Referring domains, authority signals, anchor distribution, and toxic-link exposure — plus
          a plain-English AI summary of what the profile really tells you.
        </p>
        <Link to="/" className="mt-8 inline-flex items-center gap-2 rounded-lg bg-gradient-brand px-6 py-3 text-sm font-semibold text-primary-foreground shadow-lg hover:opacity-95">
          Check backlinks →
        </Link>
        <PricingNote noun="reports" />
      </section>

      <section className="mx-auto max-w-5xl px-6 py-12 grid gap-4 md:grid-cols-3">
        <Card icon={<TrendingUp className="h-5 w-5" />} title="Authority signals" body="Estimated domain authority, referring-domain count, and topical trust." />
        <Card icon={<Link2 className="h-5 w-5" />} title="Anchor & source mix" body="Anchor-text distribution and top referring domains ranked by quality." />
        <Card icon={<ShieldCheck className="h-5 w-5" />} title="Toxic-link risk" body="PBN, link farms, and adult / gambling neighborhoods flagged automatically." />
      </section>

      <section className="mx-auto max-w-3xl px-6 py-12 prose prose-invert prose-headings:font-display">
        <h2>What the DomainIQ AI backlink report includes</h2>
        <ul>
          <li>Estimated authority and referring-domain count.</li>
          <li>Top referring domains ranked by trust and topical relevance.</li>
          <li>Anchor-text distribution — branded, exact-match, and generic mix.</li>
          <li>Toxic-link exposure and PBN pattern detection.</li>
          <li>How the backlink profile compares to top competitors in the same niche.</li>
          <li>An AI executive summary calling out the biggest opportunities and risks.</li>
        </ul>

        <h2>How backlinks feed into domain valuation</h2>
        <p>
          A clean, authoritative backlink profile is one of the highest-weighted inputs to our{" "}
          <Link to="/domain-valuation">domain valuation</Link> model. Buying an expired domain with
          legitimate legacy authority is one of the fastest paths to ranking a new project — but
          only if the profile is clean. Our <Link to="/expired-domain-checker">expired domain
          checker</Link> is built on the same signals.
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
