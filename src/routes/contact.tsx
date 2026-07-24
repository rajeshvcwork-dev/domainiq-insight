import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/site-chrome";
import { Mail, MapPin, Clock } from "lucide-react";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — DomainIQ AI" },
      { name: "description", content: "Get in touch with DomainIQ AI for support, billing, or partnerships." },
      { property: "og:title", content: "Contact — DomainIQ AI" },
      { property: "og:description", content: "Get in touch with DomainIQ AI." },
    ],
    links: [{ rel: "canonical", href: "https://domainiq-insight.lovable.app/contact" }],
  }),
  component: ContactPage,
});

function ContactPage() {
  return (
    <PageShell>
      <section className="mx-auto max-w-3xl px-6 py-12">
        <h1 className="font-display text-4xl font-semibold tracking-tight">Contact us</h1>
        <p className="mt-3 text-muted-foreground">
          Questions about billing, refunds, privacy, or partnerships? We usually respond within one
          business day.
        </p>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          <div className="panel p-5">
            <Mail className="h-5 w-5 text-primary" />
            <div className="mt-2 font-semibold">Email</div>
            <a href="mailto:support@domainiq-insight.lovable.app" className="text-sm text-muted-foreground hover:text-foreground">
              support@domainiq-insight.lovable.app
            </a>
          </div>
          <div className="panel p-5">
            <Clock className="h-5 w-5 text-primary" />
            <div className="mt-2 font-semibold">Hours</div>
            <div className="text-sm text-muted-foreground">Mon–Fri · 10:00–19:00 IST</div>
          </div>
          <div className="panel p-5">
            <MapPin className="h-5 w-5 text-primary" />
            <div className="mt-2 font-semibold">Registered office</div>
            <div className="text-sm text-muted-foreground">Bengaluru, Karnataka, India</div>
          </div>
        </div>

        <div className="panel mt-8 p-6">
          <h2 className="font-display text-xl font-semibold">Send us a message</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            The fastest way to reach us is email — please include your Razorpay Payment ID for any
            billing question.
          </p>
          <a
            href="mailto:support@domainiq-insight.lovable.app?subject=DomainIQ%20AI%20support"
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-gradient-brand px-4 py-2 text-sm font-semibold text-primary-foreground shadow-lg hover:opacity-95"
          >
            Email support
          </a>
        </div>
      </section>
    </PageShell>
  );
}
