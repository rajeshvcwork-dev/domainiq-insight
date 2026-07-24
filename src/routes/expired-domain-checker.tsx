import { createFileRoute, Link } from "@tanstack/react-router";
import { PageShell } from "@/components/site-chrome";
import { CheckCircle2, Search, Shield, History, LineChart } from "lucide-react";

const TITLE = "Expired Domain Checker — Instantly Check Any Expired Domain | DomainIQ AI";
const DESC = "Free expired domain checker powered by AI. Instantly see registration history, backlinks, SEO strength, security signals, and whether an expired domain is worth buying.";
const URL = "https://domainiq-insight.lovable.app/expired-domain-checker";

export const Route = createFileRoute("/expired-domain-checker")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { name: "keywords", content: "expired domain checker, check expired domains, expired domain lookup, expired domain finder, drop domain checker" },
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
  component: ExpiredDomainCheckerPage,
});

const FAQS = [
  { q: "What is an expired domain checker?", a: "An expired domain checker is a tool that pulls the registration status, history, backlink profile, and past content of a previously-owned domain so you can decide whether it is worth acquiring." },
  { q: "Is DomainIQ AI's expired domain checker free?", a: "Yes — every visitor gets one free preview report. Registering unlocks 500 full AI reports for a one-time fee of ₹199." },
  { q: "How do I check the history of an expired domain?", a: "Enter the domain on DomainIQ AI. We combine WHOIS, DNS, Wayback Machine, security headers, and AI analysis to reconstruct the full lifecycle of the domain." },
  { q: "How do I know if an expired domain is safe to buy?", a: "DomainIQ AI's security agent flags spam, malware, adult-industry, or trademark history, and the valuation agent produces a buy/hold/avoid recommendation with reasoning." },
];

function ExpiredDomainCheckerPage() {
  return (
    <PageShell>
      <section className="mx-auto max-w-4xl px-6 pt-16 pb-8 text-center">
        <div className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1 text-xs text-muted-foreground">
          <Search className="h-3.5 w-3.5 text-primary" /> Free expired domain checker
        </div>
        <h1 className="font-display text-4xl font-semibold tracking-tight md:text-6xl">
          Expired domain checker — <span className="text-gradient-brand">powered by AI</span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-muted-foreground md:text-lg">
          Check any expired or dropped domain in seconds. See ownership history, past content,
          backlink strength, security signals, and an AI-generated buy/hold/avoid verdict — before
          you spend a rupee at auction.
        </p>
        <Link to="/" className="mt-8 inline-flex items-center gap-2 rounded-lg bg-gradient-brand px-6 py-3 text-sm font-semibold text-primary-foreground shadow-lg hover:opacity-95">
          Check a domain now →
        </Link>
        <p className="mt-2 text-xs text-muted-foreground">1 free preview · then ₹199 for 500 reports</p>
      </section>

      <section className="mx-auto max-w-5xl px-6 py-12 grid gap-4 md:grid-cols-4">
        <Feature icon={<History className="h-5 w-5" />} title="Full registration history" body="Every WHOIS change, drop date, and re-registration reconstructed automatically." />
        <Feature icon={<Search className="h-5 w-5" />} title="Wayback content trail" body="See exactly what the domain hosted year-by-year — legit business, spam, adult, or parked." />
        <Feature icon={<Shield className="h-5 w-5" />} title="Security & trust signals" body="Malware history, blocklist status, TLS posture, and reputational red flags." />
        <Feature icon={<LineChart className="h-5 w-5" />} title="AI valuation & verdict" body="Aftermarket price band plus a clear buy / hold / avoid recommendation." />
      </section>

      <section className="mx-auto max-w-3xl px-6 py-12 prose prose-invert prose-headings:font-display">
        <h2>Why a smart expired domain checker matters</h2>
        <p>
          Most expired domain lists tell you <em>that</em> a domain dropped — they don't tell you
          <em> whether it's actually worth buying</em>. A previously-good domain can be poisoned by
          old spam, penalised by search engines, tied to a trademark, or blacklisted by security
          vendors. DomainIQ AI merges seven analysis agents so you get an investment-grade view of
          any expired domain in one click.
        </p>

        <h2>What DomainIQ AI's expired domain checker analyzes</h2>
        <ul>
          <li>WHOIS creation, transfer, and drop history.</li>
          <li>Wayback Machine snapshots — including old languages, industries, and redesigns.</li>
          <li>Backlink authority signals from public indexes.</li>
          <li>TLS / HSTS / DNSSEC posture and security headers.</li>
          <li>Trademark and brand collision risk.</li>
          <li>Aftermarket comparable sales and valuation range.</li>
          <li>An AI executive summary with a clear recommendation.</li>
        </ul>

        <h2>How to use it</h2>
        <ol>
          <li>Enter the expired domain on the <Link to="/">DomainIQ AI home page</Link>.</li>
          <li>Wait 15–40 seconds while the 7 agents run.</li>
          <li>Read the executive verdict and drill into each agent's findings.</li>
          <li>Ask the AI analyst any follow-up question about the domain.</li>
        </ol>

        <h2>Frequently asked questions</h2>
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

function Feature({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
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
