import { createFileRoute, Link } from "@tanstack/react-router";
import { PageShell } from "@/components/site-chrome";
import { History, Globe2, FileClock } from "lucide-react";

const TITLE = "Domain History Lookup — See Any Domain's Full Past | DomainIQ AI";
const DESC = "Free domain history lookup. See past owners, hosting, content, screenshots, and reputation of any domain — reconstructed by AI from WHOIS, DNS and Wayback data.";
const URL = "https://domainiq-insight.lovable.app/domain-history";

const FAQS = [
  { q: "How can I see the history of a domain?", a: "Enter the domain on DomainIQ AI. We assemble WHOIS records, DNS changes, past screenshots, and content type over time into a single timeline." },
  { q: "Is domain history public?", a: "Most historical records are public: WHOIS (subject to GDPR/RDAP redaction), DNS, Wayback Machine snapshots, and archived search-engine listings." },
  { q: "Can I see a domain's previous owner?", a: "Where WHOIS was public at the time of registration, DomainIQ AI surfaces the registrant. Newer records may be masked by privacy services." },
  { q: "How far back does domain history go?", a: "Depending on the domain, we typically show data going back to 1996–2000 via the Internet Archive, plus WHOIS records since the domain was first registered." },
];

export const Route = createFileRoute("/domain-history")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { name: "keywords", content: "domain history, domain history lookup, domain history checker, whois history, past owners of a domain, wayback lookup" },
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
  component: DomainHistoryPage,
});

function DomainHistoryPage() {
  return (
    <PageShell>
      <section className="mx-auto max-w-4xl px-6 pt-16 pb-8 text-center">
        <div className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1 text-xs text-muted-foreground">
          <History className="h-3.5 w-3.5 text-primary" /> Domain history lookup
        </div>
        <h1 className="font-display text-4xl font-semibold tracking-tight md:text-6xl">
          See the <span className="text-gradient-brand">full history</span> of any domain
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-muted-foreground md:text-lg">
          Past owners, hosting changes, redesigns, industries, and reputation — assembled into a
          clean timeline by 7 AI agents. Perfect for domain investors, brand-safety teams, and
          M&amp;A due diligence.
        </p>
        <Link to="/" className="mt-8 inline-flex items-center gap-2 rounded-lg bg-gradient-brand px-6 py-3 text-sm font-semibold text-primary-foreground shadow-lg hover:opacity-95">
          Look up a domain →
        </Link>
        <p className="mt-2 text-xs text-muted-foreground">1 free preview · ₹199 for 500 lookups</p>
      </section>

      <section className="mx-auto max-w-5xl px-6 py-12 grid gap-4 md:grid-cols-3">
        <Card icon={<FileClock className="h-5 w-5" />} title="WHOIS timeline" body="Every recorded creation, transfer, and expiry — with registrant details where public." />
        <Card icon={<Globe2 className="h-5 w-5" />} title="Content timeline" body="Wayback Machine snapshots labelled by industry, language, and quality." />
        <Card icon={<History className="h-5 w-5" />} title="Reputation timeline" body="Historical security posture, blacklist hits, and adult / spam periods flagged." />
      </section>

      <section className="mx-auto max-w-3xl px-6 py-12 prose prose-invert prose-headings:font-display">
        <h2>What DomainIQ AI's domain history lookup shows</h2>
        <ul>
          <li>First-seen date and full WHOIS creation record.</li>
          <li>All ownership transfers we can detect.</li>
          <li>Prior websites hosted on the domain, with Wayback screenshots and AI-generated summaries per era.</li>
          <li>Language, industry, and content-type classification over time.</li>
          <li>Historical security signals — TLS, headers, malware or spam periods.</li>
          <li>An AI executive summary explaining what the domain "used to be".</li>
        </ul>

        <h2>Who uses domain history lookups?</h2>
        <ul>
          <li><strong>Domain investors</strong> deciding whether an aftermarket buy is clean.</li>
          <li><strong>SEO teams</strong> checking for penalty history before a rebrand.</li>
          <li><strong>Brand and IP teams</strong> tracing prior use for infringement or defensive registration.</li>
          <li><strong>M&amp;A analysts</strong> verifying a target company's actual online history.</li>
        </ul>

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
