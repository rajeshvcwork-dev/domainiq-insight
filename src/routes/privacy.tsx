import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/site-chrome";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — DomainIQ AI" },
      { name: "description", content: "How DomainIQ AI collects, uses, and protects your personal data." },
      { property: "og:title", content: "Privacy Policy — DomainIQ AI" },
      { property: "og:description", content: "How DomainIQ AI collects, uses, and protects your personal data." },
    ],
    links: [{ rel: "canonical", href: "https://domainiq-insight.lovable.app/privacy" }],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <PageShell>
      <article className="mx-auto max-w-3xl px-6 py-12 prose prose-invert prose-headings:font-display [&>h2]:mt-10 [&>h2]:border-t [&>h2]:border-border/60 [&>h2]:pt-8 [&>li]:leading-relaxed [&>ul]:space-y-2 [&>ol]:space-y-2">
        <h1>Privacy Policy</h1>
        <p className="text-sm text-muted-foreground">Last updated: 24 July 2026</p>

        <p>
          This Privacy Policy explains how DomainIQ AI ("we", "us") handles personal data when you
          use our website and services.
        </p>

        <h2>1. Data We Collect</h2>
        <ul>
          <li><strong>Account data:</strong> email address, optional mobile number, hashed password (via our auth provider).</li>
          <li><strong>Usage data:</strong> domains you analyze, credit ledger entries, timestamps, IP address, and browser user agent.</li>
          <li><strong>Payment data:</strong> Razorpay order/payment identifiers. We do <em>not</em> store card numbers or CVVs; those are handled directly by Razorpay.</li>
          <li><strong>Preview cookie:</strong> a signed cookie tracks the single anonymous preview to prevent abuse.</li>
        </ul>

        <h2>2. How We Use Data</h2>
        <ul>
          <li>To provide domain intelligence reports and maintain your credit balance.</li>
          <li>To process payments and issue receipts.</li>
          <li>To detect fraud, abuse, and violations of our Terms.</li>
          <li>To send transactional email (account verification, receipts). We do not send marketing without your consent.</li>
        </ul>

        <h2>3. Third-Party Processors</h2>
        <ul>
          <li><strong>Razorpay Software Pvt. Ltd.</strong> — payment processing.</li>
          <li><strong>Lovable Cloud</strong> — authentication, database, and secure account infrastructure.</li>
          <li><strong>AI providers</strong> — anonymized domain metadata is sent to our AI gateway to generate reports. We do not send your email or account identifiers.</li>
        </ul>

        <h2>4. Data Retention</h2>
        <p>
          Account and analysis history is retained while your account is active. On deletion, we
          remove personal data within 30 days, except records we are legally required to keep
          (e.g. tax/GST records for 8 years).
        </p>

        <h2>5. Your Rights</h2>
        <p>
          You can access, correct, export, or delete your personal data from the Account page or by
          emailing us via the <a href="/contact">contact page</a>. If you are in the EU/UK you have
          rights under GDPR; if you are in India, you have rights under the Digital Personal Data
          Protection Act, 2023.
        </p>

        <h2>6. Cookies</h2>
        <p>
          We use strictly necessary cookies for authentication and preview tracking. We do not use
          third-party advertising cookies.
        </p>

        <h2>7. Security</h2>
        <p>
          Data is encrypted in transit (TLS 1.2+) and at rest. Row-level security policies restrict
          database access to the authenticated owner of each record.
        </p>

        <h2>8. Contact</h2>
        <p>
          Data protection queries: <a href="/contact">contact us</a>.
        </p>
      </article>
    </PageShell>
  );
}
