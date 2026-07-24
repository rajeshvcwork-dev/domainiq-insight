import { createFileRoute, Link } from "@tanstack/react-router";
import { PageShell } from "@/components/site-chrome";
import { ShieldCheck, AlertTriangle, LineChart, CheckCircle2 } from "lucide-react";

const TITLE = "Is This Expired Domain Worth Buying? — AI Verdict in 60 Seconds | DomainIQ AI";
const DESC = "Stop guessing at NameJet, GoDaddy, or Dropcatch. DomainIQ AI runs 7 agents against any expired domain and gives you a clear Buy / Hold / Avoid verdict with the reasoning behind it.";
const URL = "https://domainiq-insight.lovable.app/is-expired-domain-worth-buying";

const FAQS = [
  { q: "How do I know if an expired domain is worth buying?", a: "The domain must be clean (no spam or adult history), have legitimate backlink authority, be pronounceable and brandable, have a good extension, and price below its AI-estimated aftermarket band." },
  { q: "What are the red flags on an expired domain?", a: "Adult, gambling, pharma, or malware history; sudden backlink spikes from link farms; trademark collisions; extremely long or garbled names; ccTLDs outside your target market." },
  { q: "Are expired domains good for SEO?", a: "A clean expired domain with legitimate legacy backlinks can accelerate rankings for a new site — but a penalized or spammy expired domain will actively hurt you." },
  { q: "How much should I pay for an expired domain?", a: "Never pay above the mid-point of the AI valuation band unless you have a specific commercial use that justifies a premium. Auction fever is the #1 cause of losses in this market." },
];

export const Route = createFileRoute("/is-expired-domain-worth-buying")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { name: "keywords", content: "is this expired domain worth buying, should i buy this domain, expired domain buy or avoid, expired domain due diligence, expired domain worth" },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "article" },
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
  component: WorthBuyingPage,
});

function WorthBuyingPage() {
  return (
    <PageShell>
      <section className="mx-auto max-w-4xl px-6 pt-16 pb-8 text-center">
        <div className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1 text-xs text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5 text-primary" /> Buy / Hold / Avoid verdict
        </div>
        <h1 className="font-display text-4xl font-semibold tracking-tight md:text-6xl">
          Is this expired domain <span className="text-gradient-brand">worth buying?</span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-muted-foreground md:text-lg">
          Auction ending in 20 minutes? Get a fast, defensible verdict backed by history, security,
          backlinks, brandability, and comparable sales — before you place the bid.
        </p>
        <Link to="/" className="mt-8 inline-flex items-center gap-2 rounded-lg bg-gradient-brand px-6 py-3 text-sm font-semibold text-primary-foreground shadow-lg hover:opacity-95">
          Run a verdict now →
        </Link>
        <p className="mt-2 text-xs text-muted-foreground">1 free preview · ₹199 for 500 verdicts</p>
      </section>

      <section className="mx-auto max-w-5xl px-6 py-12 grid gap-4 md:grid-cols-3">
        <Verdict tone="good" title="Buy" body="Clean history, legitimate backlink authority, priced below fair-value mid-point." icon={<CheckCircle2 className="h-5 w-5" />} />
        <Verdict tone="warn" title="Hold" body="Interesting name but priced at or above fair value, or history has a small caveat." icon={<LineChart className="h-5 w-5" />} />
        <Verdict tone="bad" title="Avoid" body="Reputation flags, trademark risk, or auction fever pushing price far above the AI band." icon={<AlertTriangle className="h-5 w-5" />} />
      </section>

      <section className="mx-auto max-w-3xl px-6 py-12 prose prose-invert prose-headings:font-display">
        <h2>The 7-point checklist DomainIQ AI runs for you</h2>
        <ol>
          <li><strong>Registration &amp; drop history</strong> — how often has this domain changed hands?</li>
          <li><strong>Content history</strong> — was it a real business, a parked page, or something worse?</li>
          <li><strong>Backlink authority</strong> — are the referring domains legitimate?</li>
          <li><strong>Security posture</strong> — TLS, HSTS, DNSSEC, blacklist hits, malware history.</li>
          <li><strong>Trademark collision</strong> — is anyone likely to sue you over the name?</li>
          <li><strong>Brandability &amp; keyword intent</strong> — is it a name people can actually use?</li>
          <li><strong>Aftermarket valuation</strong> — what have similar names sold for?</li>
        </ol>

        <h2>How to read the verdict</h2>
        <p>
          The final verdict combines all seven agents. A <strong>Buy</strong> means the domain is
          both <em>clean</em> and <em>priced below fair value</em>. A <strong>Hold</strong> usually
          means "the domain is fine but you're overpaying". <strong>Avoid</strong> is reserved for
          reputational or legal risk — no bargain is worth a lawsuit or a Google penalty.
        </p>

        <h2>Where to run the verdict</h2>
        <p>
          Head to the <Link to="/">DomainIQ AI home page</Link>, paste the domain, and read the
          verdict in under a minute. Related tools: <Link to="/expired-domain-checker">expired
          domain checker</Link>, <Link to="/domain-history">domain history lookup</Link>, and{" "}
          <Link to="/domain-valuation">domain valuation</Link>.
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

function Verdict({ tone, title, body, icon }: { tone: "good" | "warn" | "bad"; title: string; body: string; icon: React.ReactNode }) {
  const color = tone === "good" ? "text-primary" : tone === "warn" ? "text-yellow-400" : "text-destructive";
  return (
    <div className="panel p-5">
      <div className={`mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 ${color}`}>
        {icon}
      </div>
      <h3 className="text-base font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{body}</p>
    </div>
  );
}
